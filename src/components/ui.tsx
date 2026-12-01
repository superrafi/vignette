import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { formatDate, formatPlate, type VignetteStatus } from '@/lib/domain';
import { useTheme } from '@/lib/theme';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={[styles.section, { color: t.muted }]}>{children}</Text>;
}

/** Schweizer Kontrollschild: immer schwarz auf weiss, auch im dunklen Modus. */
export function Plate({ plate, size = 'md' }: { plate: string; size?: 'md' | 'lg' }) {
  const text = formatPlate(plate) || '–';
  const lg = size === 'lg';
  return (
    <View style={[styles.plate, lg && styles.plateLg]}>
      <View style={[styles.plateMark, lg && { width: 8, height: 8 }]} />
      <Text style={[styles.plateText, lg && { fontSize: 26 }]}>{text}</Text>
    </View>
  );
}

export function statusText(s: VignetteStatus): string {
  switch (s.state) {
    case 'ok':
      return `Vignette ${s.year} vorhanden`;
    case 'expiring':
      return `Vignette ${s.year} fehlt · alte gilt bis ${formatDate(s.until)}`;
    case 'missing':
      return `Keine gültige Vignette`;
    case 'notNeeded':
      return 'Keine Vignette nötig';
  }
}

export function StatusChip({ status }: { status: VignetteStatus }) {
  const t = useTheme();
  const c = {
    ok: [t.ok, t.okBg],
    expiring: [t.warn, t.warnBg],
    missing: [t.bad, t.badBg],
    notNeeded: [t.muted, t.neutralBg],
  }[status.state];
  return (
    <View style={[styles.chip, { backgroundColor: c[1] }]}>
      <Text style={[styles.chipText, { color: c[0] }]}>{statusText(status)}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'plain';
  disabled?: boolean;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.accent : variant === 'plain' ? 'transparent' : t.neutralBg;
  const fg = variant === 'primary' ? t.onAccent : variant === 'danger' ? t.bad : t.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        variant === 'plain' && { paddingHorizontal: 4 },
      ]}>
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Choice<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.choiceRow}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.choice, { borderColor: on ? t.ink : t.line, backgroundColor: on ? t.ink : 'transparent' }]}>
            <Text style={{ color: on ? t.bg : t.ink, fontSize: 15, fontWeight: '500' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        {...props}
        style={[styles.input, { borderColor: t.line, color: t.ink, backgroundColor: t.card }, props.style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 12 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 0.4, marginTop: 12, marginBottom: -4, marginLeft: 4 },
  plate: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderColor: '#16181D',
    borderWidth: 1.5,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  plateLg: { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 2, borderRadius: 8, gap: 10 },
  plateMark: { width: 6, height: 6, borderRadius: 1, backgroundColor: '#C8102E' },
  plateText: { color: '#16181D', fontSize: 15, fontWeight: '700', letterSpacing: 1, fontVariant: ['tabular-nums'] },
  chip: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontSize: 13, fontWeight: '600' },
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 40, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 17 },
});
