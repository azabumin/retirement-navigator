import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { calcHighCostMedical, medicalBracketLabel } from '../lib/calculators';
import { useLang } from '../lib/useLang';
import type { HighCostMedicalResult, MedicalIncomeBracket } from '../types';

const BRACKETS: { value: MedicalIncomeBracket; labelKey: string }[] = [
  { value: 'a', labelKey: 'bracketA' },
  { value: 'i', labelKey: 'bracketI' },
  { value: 'u', labelKey: 'bracketU' },
  { value: 'e', labelKey: 'bracketE' },
  { value: 'o', labelKey: 'bracketO' },
];

function formatYen(n: number): string {
  return `¥${Math.round(n).toLocaleString('ja-JP')}`;
}

export default function KogakuScreen() {
  const { lang, setLang, t } = useLang();
  const [bracket, setBracket] = useState<MedicalIncomeBracket>('u');
  const [totalCost, setTotalCost] = useState('300000');
  const [result, setResult] = useState<HighCostMedicalResult | null>(null);

  function handleCalculate() {
    const cost = parseInt(totalCost.replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(cost) || cost <= 0) return;
    setResult(calcHighCostMedical(bracket, cost));
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <Link href="/" style={s.backLink}>
          {t.back}
        </Link>
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.kogakuTitle}</Text>
      <Text style={[s.body, { textAlign: 'center', marginBottom: 16 }]}>{t.kogakuIntro}</Text>

      <View style={s.card}>
        <Text style={s.inputLabel}>{t.bracketLabel}</Text>
        <View style={s.optionRow}>
          {BRACKETS.map((b) => {
            const active = b.value === bracket;
            return (
              <TouchableOpacity
                key={b.value}
                style={[s.optionChip, active && s.optionChipActive]}
                onPress={() => setBracket(b.value)}
              >
                <Text style={[s.optionChipText, active && s.optionChipTextActive]}>
                  {t[b.labelKey]} ({medicalBracketLabel(b.value)})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={s.inputLabel}>{t.totalMedicalCostLabel}</Text>
        <TextInput
          style={s.input}
          value={totalCost}
          onChangeText={setTotalCost}
          keyboardType="numeric"
          placeholder="300000"
        />

        <TouchableOpacity style={s.primaryButton} onPress={handleCalculate} accessibilityRole="button">
          <Text style={s.primaryButtonText}>{t.calculate}</Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={s.resultCard}>
          <View style={s.resultRow}>
            <Text style={s.resultRowLabel}>{t.selfPayLimitLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.selfPayLimit)}</Text>
          </View>
          <View style={s.resultRow}>
            <Text style={s.resultRowLabel}>{t.savedAmountLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.savedAmount)}</Text>
          </View>
          <View style={s.resultRow}>
            <Text style={s.resultRowLabel}>{t.multipleUseLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.multipleUseLimit)}</Text>
          </View>
          <View style={[s.resultRow, { borderBottomWidth: 0 }]}>
            <Text style={s.resultRowLabel}>{t.annualCapLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.annualCapAcrossHousehold)}</Text>
          </View>
        </View>
      )}

      <Text style={[s.muted, { marginTop: 16 }]}>{t.kogakuNote}</Text>
      <Text style={[s.muted, { marginTop: 12 }]}>{t.disclaimerGeneral}</Text>
    </ScrollView>
  );
}
