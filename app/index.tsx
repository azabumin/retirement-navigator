import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { getTier, trialDaysRemaining } from '../lib/membership';
import { ensureTrialStart } from '../lib/storage';
import { useLang } from '../lib/useLang';

const TOOLS: { href: '/kogaku' | '/kaigo' | '/souzoku' | '/hikaku' | '/ocr'; titleKey: string; descKey: string; badge?: string }[] = [
  { href: '/kogaku', titleKey: 'kogakuTitle', descKey: 'kogakuDesc' },
  { href: '/kaigo', titleKey: 'kaigoTitle', descKey: 'kaigoDesc' },
  { href: '/souzoku', titleKey: 'souzokuTitle', descKey: 'souzokuDesc' },
  { href: '/hikaku', titleKey: 'hikakuTitle', descKey: 'hikakuDesc' },
  { href: '/ocr', titleKey: 'ocrTitle', descKey: 'ocrDesc', badge: 'trial' },
];

export default function HomeScreen() {
  const { lang, setLang, t } = useLang();
  const [trialStart, setTrialStart] = useState<string | null>(null);

  useEffect(() => {
    ensureTrialStart().then(setTrialStart);
  }, []);

  const tier = trialStart ? getTier(trialStart) : 'free';
  const daysLeft = trialStart ? trialDaysRemaining(trialStart) : 0;

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <View />
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.appTitle}</Text>
      <Text style={s.subtitle}>{t.appSubtitle}</Text>
      <Text style={[s.body, styles.homeIntro]}>{t.homeIntro}</Text>

      {tier === 'trial' && <Text style={styles.trialBadge}>{t.trialDaysLeftTemplate.replace('{days}', String(daysLeft))}</Text>}
      {tier === 'free' && <Text style={styles.trialBadge}>{t.freeForeverNote}</Text>}

      {TOOLS.map((tool) => (
        <Link key={tool.href} href={tool.href} asChild>
          <TouchableOpacity style={s.card} accessibilityRole="button">
            <Text style={styles.cardTitle}>{t[tool.titleKey]}</Text>
            <Text style={s.muted}>{t[tool.descKey]}</Text>
          </TouchableOpacity>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  homeIntro: {
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  trialBadge: {
    alignSelf: 'center',
    backgroundColor: COLORS.chipBg,
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '700',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.lg,
    textAlign: 'center',
    overflow: 'hidden',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
});
