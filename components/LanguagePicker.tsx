import { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { screenStyles as s } from './screenStyles';
import { LANGUAGES } from '../types';
import type { Lang } from '../types';

export function LanguagePicker({
  lang,
  onChange,
  chooseLanguageLabel,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
  chooseLanguageLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang)!;

  return (
    <>
      <TouchableOpacity
        style={s.langSwitch}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={chooseLanguageLabel}
      >
        <Text style={s.langSwitchText}>{current.native} ▾</Text>
      </TouchableOpacity>

      {open && (
        <View style={s.modalBackdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setOpen(false)} />
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{chooseLanguageLabel}</Text>
            <FlatList
              data={LANGUAGES}
              keyExtractor={(item) => item.code}
              style={s.modalList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.langOption, item.code === lang && s.langOptionActive]}
                  onPress={() => {
                    onChange(item.code);
                    setOpen(false);
                  }}
                >
                  <Text style={[s.langOptionNative, item.code === lang && s.langOptionActiveText]}>{item.native}</Text>
                  <Text style={s.langOptionEnglish}>{item.english}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      )}
    </>
  );
}
