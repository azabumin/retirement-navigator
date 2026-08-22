import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { analyzeHealthRecordPhoto, AnalyzeError } from '../lib/api';
import { canUseOcr, getTier, trialDaysRemaining } from '../lib/membership';
import { ensureTrialStart, incrementOcrCountToday, loadOcrCountToday } from '../lib/storage';
import { useLang } from '../lib/useLang';
import type { HealthRecordSummary } from '../types';

const FLAG_COLOR: Record<string, string> = {
  normal: COLORS.primary,
  attention: COLORS.danger,
  unclear: COLORS.textMuted,
};

export default function OcrScreen() {
  const { lang, setLang, t } = useLang();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<HealthRecordSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [trialStart, setTrialStart] = useState<string | null>(null);
  const [ocrCountToday, setOcrCountToday] = useState(0);

  useEffect(() => {
    ensureTrialStart().then(setTrialStart);
    loadOcrCountToday().then(setOcrCountToday);
  }, []);

  const tier = trialStart ? getTier(trialStart) : 'free';
  const daysLeft = trialStart ? trialDaysRemaining(trialStart) : 0;
  const allowed = canUseOcr(tier, ocrCountToday);

  async function analyze(uri: string) {
    setAnalyzing(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const manipulated = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1200 } }], {
        compress: 0.75,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      });
      if (!manipulated.base64) throw new Error('no base64 output');
      const summary = await analyzeHealthRecordPhoto(manipulated.base64, 'image/jpeg', lang);
      setResult(summary);
      const next = await incrementOcrCountToday();
      setOcrCountToday(next);
    } catch (e) {
      if (e instanceof AnalyzeError) {
        setErrorMsg(e.code === 'network' ? t.errorNetwork : e.code === 'rate_limited' ? t.errorRateLimited : t.errorServer);
      } else {
        setErrorMsg(t.errorServer);
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function handlePick(source: 'camera' | 'library') {
    if (!allowed) return;
    setErrorMsg(null);
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;

      const pickerResult =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });

      if (pickerResult.canceled || !pickerResult.assets?.length) return;

      const uri = pickerResult.assets[0].uri;
      setImageUri(uri);
      setResult(null);
      await analyze(uri);
    } catch {
      setErrorMsg(t.errorServer);
    }
  }

  function reset() {
    setImageUri(null);
    setResult(null);
    setErrorMsg(null);
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <Link href="/" style={s.backLink}>
          {t.back}
        </Link>
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.ocrTitle}</Text>
      <Text style={[s.body, styles.intro]}>{t.ocrIntro}</Text>

      {tier === 'trial' ? (
        <Text style={styles.badge}>{t.trialDaysLeftShort.replace('{days}', String(daysLeft))}</Text>
      ) : (
        <Text style={styles.badge}>
          {ocrCountToday}/1 · {t.freeForeverNote}
        </Text>
      )}

      {!imageUri && (
        <View style={s.card}>
          {allowed ? (
            <>
              <TouchableOpacity style={s.primaryButton} onPress={() => handlePick('camera')}>
                <Text style={s.primaryButtonText}>{t.takePhoto}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.secondaryButton} onPress={() => handlePick('library')}>
                <Text style={s.secondaryButtonText}>{t.pickPhoto}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={s.errorText}>{t.errorFreeLimitReached}</Text>
          )}
        </View>
      )}

      {imageUri && (
        <View style={s.card}>
          <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />

          {analyzing && (
            <View style={styles.centerBlock}>
              <ActivityIndicator color={COLORS.primary} size="large" />
              <Text style={s.muted}>{t.analyzing}</Text>
            </View>
          )}

          {!analyzing && errorMsg && (
            <View style={styles.centerBlock}>
              <Text style={s.errorText}>{errorMsg}</Text>
              <TouchableOpacity style={s.primaryButton} onPress={() => analyze(imageUri)}>
                <Text style={s.primaryButtonText}>{t.retry}</Text>
              </TouchableOpacity>
            </View>
          )}

          {!analyzing && !errorMsg && result && (
            <View>
              <Text style={styles.docType}>{result.documentType}</Text>

              <Text style={s.sectionHeading}>{t.itemsTitle}</Text>
              {result.items.map((item, index) => (
                <View key={`${item.label}-${index}`} style={styles.itemCard}>
                  <View style={styles.itemHeaderRow}>
                    <Text style={styles.itemLabel}>{item.label}</Text>
                    <Text style={[styles.flagChip, { color: FLAG_COLOR[item.flag] ?? COLORS.text }]}>
                      {item.flag === 'normal' ? t.flagNormal : item.flag === 'attention' ? t.flagAttention : t.flagUnclear}
                    </Text>
                  </View>
                  <Text style={styles.itemValue}>{item.value}</Text>
                  {!!item.note && <Text style={s.muted}>{item.note}</Text>}
                </View>
              ))}

              <Text style={s.sectionHeading}>{t.generalNotesTitle}</Text>
              <Text style={s.body}>{result.generalNotes}</Text>
              <Text style={[s.muted, { marginTop: SPACING.sm }]}>{t.ocrDisclaimer}</Text>
            </View>
          )}

          <TouchableOpacity style={s.secondaryButton} onPress={reset}>
            <Text style={s.secondaryButtonText}>{t.tryAnother}</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  intro: { textAlign: 'center', marginBottom: SPACING.sm },
  badge: {
    alignSelf: 'center',
    backgroundColor: COLORS.chipBg,
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '700',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  preview: { width: '100%', height: 240, borderRadius: RADIUS.md, backgroundColor: COLORS.chipBg, marginBottom: SPACING.sm },
  centerBlock: { alignItems: 'center', paddingVertical: SPACING.lg, gap: SPACING.sm },
  docType: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.sm },
  itemCard: { backgroundColor: COLORS.chipBg, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm },
  itemHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemLabel: { fontSize: 15, fontWeight: '800', color: COLORS.text, flex: 1 },
  flagChip: { fontSize: 12, fontWeight: '700' },
  itemValue: { fontSize: 15, color: COLORS.primaryDark, fontWeight: '700', marginTop: 2, marginBottom: 4 },
});
