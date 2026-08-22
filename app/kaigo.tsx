import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';

import { LanguagePicker } from '../components/LanguagePicker';
import { screenStyles as s } from '../components/screenStyles';
import { calcCareBurdenRate } from '../lib/calculators';
import { useLang } from '../lib/useLang';
import type { CareBurdenResult } from '../types';

export default function KaigoScreen() {
  const { lang, setLang, t } = useLang();
  const [totalIncome, setTotalIncome] = useState('150');
  const [pensionIncome, setPensionIncome] = useState('260');
  const [isMulti, setIsMulti] = useState(false);
  const [result, setResult] = useState<CareBurdenResult | null>(null);

  function handleCalculate() {
    const income = parseFloat(totalIncome);
    const pension = parseFloat(pensionIncome);
    if (Number.isNaN(income) || Number.isNaN(pension)) return;
    setResult(calcCareBurdenRate(income, pension, isMulti));
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <View style={s.topRow}>
        <Link href="/" style={s.backLink}>
          {t.back}
        </Link>
        <LanguagePicker lang={lang} onChange={setLang} chooseLanguageLabel={t.chooseLanguage} />
      </View>

      <Text style={s.title}>{t.kaigoTitle}</Text>
      <Text style={[s.body, { textAlign: 'center', marginBottom: 16 }]}>{t.kaigoIntro}</Text>

      <View style={s.card}>
        <Text style={s.inputLabel}>{t.totalIncomeLabel}</Text>
        <TextInput style={s.input} value={totalIncome} onChangeText={setTotalIncome} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.pensionIncomeLabel}</Text>
        <TextInput style={s.input} value={pensionIncome} onChangeText={setPensionIncome} keyboardType="numeric" />

        <Text style={s.inputLabel}>{t.householdTypeLabel}</Text>
        <View style={s.optionRow}>
          <TouchableOpacity style={[s.optionChip, !isMulti && s.optionChipActive]} onPress={() => setIsMulti(false)}>
            <Text style={[s.optionChipText, !isMulti && s.optionChipTextActive]}>{t.householdSingle}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.optionChip, isMulti && s.optionChipActive]} onPress={() => setIsMulti(true)}>
            <Text style={[s.optionChipText, isMulti && s.optionChipTextActive]}>{t.householdMulti}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.primaryButton} onPress={handleCalculate} accessibilityRole="button">
          <Text style={s.primaryButtonText}>{t.calculate}</Text>
        </TouchableOpacity>
      </View>

      {result && (
        <View style={s.resultCard}>
          <View style={[s.resultRow, { borderBottomWidth: 0 }]}>
            <Text style={s.resultRowLabel}>{t.careBurdenResultLabel}</Text>
            <Text style={s.resultRowValue}>{result.rate}割</Text>
          </View>
        </View>
      )}

      <Text style={[s.muted, { marginTop: 16 }]}>{t.kaigoNote}</Text>
      <Text style={[s.muted, { marginTop: 12 }]}>{t.disclaimerGeneral}</Text>
    </ScrollView>
  );
}
