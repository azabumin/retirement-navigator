import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { TouchableOpacity } from 'react-native';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { calcDelayComparison } from '../lib/calculators';
import { useLang } from '../lib/useLang';
import type { DelayComparisonResult } from '../types';

function formatYen(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}¥${Math.abs(Math.round(n)).toLocaleString('ja-JP')}`;
}

export default function HikakuScreen() {
  const { lang, setLang, t } = useLang();
  const [currentAge, setCurrentAge] = useState('50');
  const [currentPremium, setCurrentPremium] = useState('5000');
  const [delayYears, setDelayYears] = useState('5');
  const [futurePremium, setFuturePremium] = useState('7000');
  const [payoutEndAge, setPayoutEndAge] = useState('80');
  const [result, setResult] = useState<DelayComparisonResult | null>(null);

  function handleCalculate() {
    const values = {
      currentAge: parseInt(currentAge, 10),
      currentMonthlyPremium: parseInt(currentPremium, 10),
      delayYears: parseInt(delayYears, 10),
      futureMonthlyPremium: parseInt(futurePremium, 10),
      payoutEndAge: parseInt(payoutEndAge, 10),
    };
    if (Object.values(values).some((v) => Number.isNaN(v))) return;
    setResult(calcDelayComparison(values));
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <Link href="/" style={s.backLink}>
          {t.back}
        </Link>
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.hikakuTitle}</Text>
      <Text style={[s.body, { textAlign: 'center', marginBottom: 8 }]}>{t.hikakuIntro}</Text>
      <Text style={[s.muted, { textAlign: 'center', marginBottom: 16 }]}>{t.hikakuHelperLink}</Text>

      <View style={s.card}>
        <Text style={s.inputLabel}>{t.currentAgeLabel}</Text>
        <TextInput style={s.input} value={currentAge} onChangeText={setCurrentAge} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.currentPremiumLabel}</Text>
        <TextInput style={s.input} value={currentPremium} onChangeText={setCurrentPremium} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.delayYearsLabel}</Text>
        <TextInput style={s.input} value={delayYears} onChangeText={setDelayYears} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.futurePremiumLabel.replace('{years}', delayYears)}</Text>
        <TextInput style={s.input} value={futurePremium} onChangeText={setFuturePremium} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.payoutEndAgeLabel}</Text>
        <TextInput style={s.input} value={payoutEndAge} onChangeText={setPayoutEndAge} keyboardType="numeric" />

        <TouchableOpacity style={s.primaryButton} onPress={handleCalculate} accessibilityRole="button">
          <Text style={s.primaryButtonText}>{t.calculate}</Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={s.resultCard}>
          <View style={s.resultRow}>
            <Text style={s.resultRowLabel}>{t.extraLifetimeCostLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.extraLifetimeCost)}</Text>
          </View>
          <View style={[s.resultRow, { borderBottomWidth: 0 }]}>
            <Text style={s.resultRowLabel}>{t.monthsLostLabel}</Text>
            <Text style={s.resultRowValue}>
              {result.monthsOfPremiumLostToDelay}
              {t.monthsUnit}
            </Text>
          </View>
        </View>
      )}

      <Text style={[s.muted, { marginTop: 16 }]}>{t.hikakuNote}</Text>
      <Text style={[s.muted, { marginTop: 12 }]}>{t.disclaimerGeneral}</Text>
    </ScrollView>
  );
}
