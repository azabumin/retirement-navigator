import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { calcInheritanceExemption } from '../lib/calculators';
import { useLang } from '../lib/useLang';
import type { InheritanceResult } from '../types';

function formatYen(n: number): string {
  return `¥${Math.round(n).toLocaleString('ja-JP')}`;
}

export default function SouzokuScreen() {
  const { lang, setLang, t } = useLang();
  const [heirs, setHeirs] = useState('2');
  const [result, setResult] = useState<InheritanceResult | null>(null);

  function handleCalculate() {
    const n = parseInt(heirs, 10);
    if (Number.isNaN(n) || n < 0) return;
    setResult(calcInheritanceExemption(n));
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <Link href="/" style={s.backLink}>
          {t.back}
        </Link>
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.souzokuTitle}</Text>
      <Text style={[s.body, { textAlign: 'center', marginBottom: 16 }]}>{t.souzokuIntro}</Text>

      <View style={s.card}>
        <Text style={s.inputLabel}>{t.heirsCountLabel}</Text>
        <TextInput style={s.input} value={heirs} onChangeText={setHeirs} keyboardType="numeric" />

        <TouchableOpacity style={s.primaryButton} onPress={handleCalculate} accessibilityRole="button">
          <Text style={s.primaryButtonText}>{t.calculate}</Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={s.resultCard}>
          <View style={s.resultRow}>
            <Text style={s.resultRowLabel}>{t.lifeInsuranceExemptionLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.lifeInsuranceExemption)}</Text>
          </View>
          <View style={[s.resultRow, { borderBottomWidth: 0 }]}>
            <Text style={s.resultRowLabel}>{t.basicDeductionLabel}</Text>
            <Text style={s.resultRowValue}>{formatYen(result.basicDeduction)}</Text>
          </View>
        </View>
      )}

      <Text style={[s.muted, { marginTop: 16 }]}>{t.souzokuNote}</Text>
      <Text style={[s.muted, { marginTop: 12 }]}>{t.disclaimerGeneral}</Text>
    </ScrollView>
  );
}
