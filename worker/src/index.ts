declare global {
  interface Env {
    ANTHROPIC_API_KEY: string;
    ALLOWED_ORIGINS: string;
    RATE_LIMIT_KV: KVNamespace;
  }
}

const PER_IP_DAILY_LIMIT = 20;
const GLOBAL_DAILY_LIMIT = 300;
const MAX_BASE64_LENGTH = 8_000_000; // ~6MB image
const MODEL = 'claude-haiku-4-5';
const ALLOWED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type Lang = 'ja' | 'ko' | 'en' | 'vi' | 'zh' | 'id' | 'tl' | 'th' | 'my' | 'ne' | 'pt';

const LANGUAGE_NAMES: Record<Lang, string> = {
  ja: 'Japanese',
  ko: 'Korean',
  en: 'English',
  vi: 'Vietnamese',
  zh: 'Chinese',
  id: 'Indonesian',
  tl: 'Filipino (Tagalog)',
  th: 'Thai',
  my: 'Burmese',
  ne: 'Nepali',
  pt: 'Portuguese',
};

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    documentType: {
      type: 'string',
      description: 'What kind of document this is (e.g. health checkup result, medication notebook), in the target language.',
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Name of the test/measurement or medication, in the target language.' },
          value: { type: 'string', description: 'The reading or dose exactly as printed (numbers/units stay as printed).' },
          flag: {
            type: 'string',
            enum: ['normal', 'attention', 'unclear'],
            description:
              "Base this ONLY on markings already on the document itself (a printed reference range the value falls outside of, a printed checkmark/asterisk/highlight next to it, or text illegible/unreadable). NEVER use your own clinical judgment about whether a value is concerning -- if the document doesn't mark it, use 'normal'. This app must never diagnose.",
          },
          note: {
            type: 'string',
            description: "Brief plain-language restatement of what's printed near this item (e.g. a printed reference range), in the target language. Empty string if there's nothing beyond the label/value.",
          },
        },
        required: ['label', 'value', 'flag', 'note'],
        additionalProperties: false,
      },
    },
    generalNotes: {
      type: 'string',
      description:
        'Brief overall note, in the target language. Must state this is a plain-language restatement of what is printed on the document, not a diagnosis or medical advice, and that the reader should ask a doctor or pharmacist with questions.',
    },
  },
  required: ['documentType', 'items', 'generalNotes'],
  additionalProperties: false,
} as const;

function buildPrompt(targetLanguageName: string): string {
  return `CRITICAL SAFETY RULE -- NEVER DIAGNOSE, NEVER ADD YOUR OWN MEDICAL JUDGMENT: Your only
job is to transcribe what is printed on this document and restate it in plain language. The
"flag" field for each item must be based SOLELY on markings that are ALREADY on the document
itself -- a printed reference range the value falls outside of, a printed checkmark, asterisk,
highlight, or explicit "要精査"/"異常" style marking next to it. If the document does not mark
an item as notable, the flag is "normal" even if you personally think the number looks
unusual -- you are not qualified to make that judgment and must not attempt to. This is a
health-record ORGANIZER, not a diagnostic tool.

CRITICAL LANGUAGE RULE: The reader speaks ${targetLanguageName} and cannot read the document's
own language. Every field you output must be written entirely in ${targetLanguageName}. Only a
proper/brand name (e.g. a specific medication brand) may stay as printed if it has no natural
translation. Numbers and units printed on the document (values, reference ranges) stay as
printed -- do not convert units.

Analyze the photo of a health checkup result sheet or medication notebook (お薬手帳). The text
may be in Japanese, Korean, or another language -- read it regardless of which.

1. Identify what kind of document this is.
2. List each test/measurement or medication line shown, with its value/dose exactly as printed.
3. For each item, set flag based only on the document's own markings (see the safety rule
   above) and briefly restate any printed reference range or note near it, in plain language.
4. Write a brief overall note that this is not a diagnosis or medical advice, and the reader
   should ask a doctor or pharmacist with questions.
5. If any part of the photo is blurry or illegible, mark that item's flag as "unclear" rather
   than guessing at the value.

FINAL CHECK before answering: re-read every flag you're about to output and confirm it comes
from an actual marking on the document, not your own assessment of the number. Then confirm
every field is written in ${targetLanguageName}, not the document's own language.`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? '';
    const corsHeaders = buildCorsHeaders(origin, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (url.pathname !== '/analyze' || request.method !== 'POST') {
      return jsonResponse({ error: 'not_found' }, 404, corsHeaders);
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const today = new Date().toISOString().slice(0, 10);
    const ipKey = `ip:${ip}:${today}`;
    const globalKey = `global:${today}`;

    const [ipCountRaw, globalCountRaw] = await Promise.all([
      env.RATE_LIMIT_KV.get(ipKey),
      env.RATE_LIMIT_KV.get(globalKey),
    ]);
    const ipCount = parseInt(ipCountRaw ?? '0', 10);
    const globalCount = parseInt(globalCountRaw ?? '0', 10);

    if (ipCount >= PER_IP_DAILY_LIMIT || globalCount >= GLOBAL_DAILY_LIMIT) {
      return jsonResponse({ error: 'rate_limited' }, 429, corsHeaders);
    }

    let body: { image?: unknown; mediaType?: unknown; lang?: unknown };
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'invalid_json' }, 400, corsHeaders);
    }

    if (typeof body.image !== 'string' || body.image.length === 0) {
      return jsonResponse({ error: 'missing_image' }, 400, corsHeaders);
    }
    if (body.image.length > MAX_BASE64_LENGTH) {
      return jsonResponse({ error: 'image_too_large' }, 413, corsHeaders);
    }
    const mediaType =
      typeof body.mediaType === 'string' && ALLOWED_MEDIA_TYPES.includes(body.mediaType) ? body.mediaType : 'image/jpeg';
    const lang: Lang = typeof body.lang === 'string' && body.lang in LANGUAGE_NAMES ? (body.lang as Lang) : 'en';

    const dayTtlSeconds = 60 * 60 * 26;
    await Promise.all([
      env.RATE_LIMIT_KV.put(ipKey, String(ipCount + 1), { expirationTtl: dayTtlSeconds }),
      env.RATE_LIMIT_KV.put(globalKey, String(globalCount + 1), { expirationTtl: dayTtlSeconds }),
    ]);

    try {
      const summary = await callClaude(body.image, mediaType, lang, env.ANTHROPIC_API_KEY);
      return jsonResponse(summary, 200, corsHeaders);
    } catch (err) {
      console.error('analysis_failed', err);
      return jsonResponse({ error: 'analysis_failed' }, 502, corsHeaders);
    }
  },
};

function buildCorsHeaders(origin: string, env: Env): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(data: unknown, status: number, corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

async function callClaude(base64Image: string, mediaType: string, lang: Lang, apiKey: string) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 3072,
      temperature: 0,
      output_config: { format: { type: 'json_schema', schema: SUMMARY_SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Image } },
            { type: 'text', text: buildPrompt(LANGUAGE_NAMES[lang]) },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Claude API ${response.status}: ${errText}`);
  }

  const data = (await response.json()) as {
    stop_reason: string;
    content: { type: string; text?: string }[];
  };

  if (data.stop_reason === 'refusal') {
    throw new Error('model refused the request');
  }

  const textBlock = data.content.find((block) => block.type === 'text');
  if (!textBlock?.text) {
    throw new Error('no text block in Claude response');
  }

  return JSON.parse(textBlock.text);
}
