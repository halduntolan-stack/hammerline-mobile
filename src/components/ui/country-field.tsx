import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { countryList, countryName } from '@/lib/countries';
import { useI18n } from '@/lib/i18n';

import { AppText } from './text';

const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Country chosen from a list; the form still sends the two-letter code. */
export function CountryField({ label, value, onChange, labelStyle = 'label' }: { label: string; value: string; onChange: (code: string) => void; labelStyle?: 'label' | 'tiny' }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const countries = useMemo(() => countryList(locale), [locale]);
  const shown = countries.filter((c) => plain(c.name).includes(plain(query.trim())));
  const close = () => { setOpen(false); setQuery(''); };
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <AppText variant={labelStyle} color={Colors.creamFaint} style={{ marginBottom: 6 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? countryName(value, locale) : t('auth.selectCountry')}`} onPress={() => setOpen(true)} style={styles.field}>
        <AppText variant="body" color={value ? Colors.cream : Colors.creamFaint} style={{ flex: 1 }} numberOfLines={1}>{value ? countryName(value, locale) : t('auth.selectCountry')}</AppText>
        <View style={styles.chevron} />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.head}>
            <AppText variant="title" color={Colors.cream} style={{ flex: 1 }}>{t('auth.selectCountry')}</AppText>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={12}><AppText variant="body" weight="600" color={Colors.gold}>{t('common.close')}</AppText></Pressable>
          </View>
          <TextInput value={query} onChangeText={setQuery} placeholder={t('common.search')} placeholderTextColor={Colors.creamFaint} accessibilityLabel={t('common.search')} autoCorrect={false} style={styles.search} />
          <FlatList
            data={shown}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: item.code === value }} onPress={() => { onChange(item.code); close(); }} style={styles.row}>
                <AppText variant="body" weight={item.code === value ? '700' : undefined} color={item.code === value ? Colors.gold : Colors.cream}>{item.name}</AppText>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: 'rgba(23,19,15,0.04)', paddingHorizontal: Spacing.md },
  chevron: { width: 8, height: 8, borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: Colors.creamMuted, transform: [{ rotate: '45deg' }], marginTop: -4 },
  safe: { flex: 1, backgroundColor: Colors.navy },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  search: { minHeight: 46, marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navySoft, color: Colors.cream, paddingHorizontal: Spacing.md, fontSize: 15 },
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.lg, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
});
