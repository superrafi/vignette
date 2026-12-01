import * as Clipboard from 'expo-clipboard';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Choice, Field, Plate, SectionTitle, StatusChip } from '@/components/ui';
import {
  PRICE_CHF,
  SHOP_URL,
  VEHICLE_KINDS,
  coveringVignette,
  formatDate,
  formatPlate,
  normalizePlate,
  parseDate,
  validUntil,
  validYears,
  vignetteStatus,
} from '@/lib/domain';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

const SUGGESTIONS = ['MFK', 'Service', 'Reifenwechsel', 'Versicherung'];

export default function VehicleDetail() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { state, today } = store;
  const vehicle = state.vehicles.find((v) => v.id === id);

  // Jahrgang, für den gerade der Shop geöffnet wurde
  const [buying, setBuying] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');

  if (!vehicle) return null;

  const status = vignetteStatus(vehicle, state.vignettes, today);
  const years = validYears(today);
  const plate = normalizePlate(vehicle.plate);
  const history = state.vignettes
    .filter((v) => (v.kind === 'e' ? normalizePlate(v.plate ?? '') === plate : v.vehicleId === vehicle.id))
    .sort((a, b) => b.year - a.year);
  const sharing = state.vehicles.filter((v) => v.id !== vehicle.id && normalizePlate(v.plate) === plate);
  const appointments = state.appointments
    .filter((a) => a.vehicleId === vehicle.id)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));

  const buy = async (year: number) => {
    await Clipboard.setStringAsync(plate).catch(() => {});
    setBuying(year);
    await WebBrowser.openBrowserAsync(SHOP_URL).catch(() => {});
  };

  const dueISO = parseDate(due);
  const addAppointment = () => {
    if (!title.trim() || !dueISO) return;
    store.addAppointment({ vehicleId: vehicle.id, title: title.trim(), due: dueISO });
    setTitle('');
    setDue('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: vehicle.name }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
        <View style={{ gap: 10, alignItems: 'flex-start' }}>
          <Plate plate={vehicle.plate} size="lg" />
          <Text style={{ color: t.muted, fontSize: 15 }}>
            {VEHICLE_KINDS.find((k) => k.value === vehicle.kind)?.label}
            {sharing.length > 0 ? ` · Wechselschild mit ${sharing.map((v) => v.name).join(', ')}` : ''}
          </Text>
        </View>

        <SectionTitle>VIGNETTE</SectionTitle>
        {vehicle.needsVignette ? (
          <Card>
            <StatusChip status={status} />

            {buying !== null ? (
              <View style={[styles.confirm, { backgroundColor: t.neutralBg }]}>
                <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>
                  Hast du die E-Vignette {buying} gekauft?
                </Text>
                <View style={styles.row}>
                  <Button
                    label="Ja, eintragen"
                    onPress={() => {
                      store.addVignette(vehicle, buying, 'e');
                      setBuying(null);
                    }}
                  />
                  <Button label="Nein" variant="plain" onPress={() => setBuying(null)} />
                </View>
              </View>
            ) : null}

            {years.map((year) => {
              const have = coveringVignette(vehicle, state.vignettes, year);
              if (have) {
                return (
                  <Text key={year} style={{ color: t.muted, fontSize: 15 }}>
                    {year}: {have.kind === 'e' ? 'E-Vignette' : 'Klebevignette'}, gültig bis{' '}
                    {formatDate(validUntil(year))}
                  </Text>
                );
              }
              if (buying !== null || status.state === 'ok') return null;
              const record = (
                <View style={styles.row}>
                  <Button label="E-Vignette" variant="secondary" onPress={() => store.addVignette(vehicle, year, 'e')} />
                  <Button
                    label="Klebevignette"
                    variant="secondary"
                    onPress={() => store.addVignette(vehicle, year, 'sticker')}
                  />
                </View>
              );
              // Im Dezember und Januar gilt auch der alte Jahrgang noch: nur zum Eintragen anbieten.
              if (year !== years[0]) {
                return (
                  <View key={year} style={{ gap: 8 }}>
                    <Text style={{ color: t.muted, fontSize: 14, lineHeight: 20 }}>
                      Hast du noch die Vignette {year}? Sie gilt bis {formatDate(validUntil(year))}.
                    </Text>
                    {record}
                  </View>
                );
              }
              return (
                <View key={year} style={{ gap: 8 }}>
                  <Button label={`E-Vignette ${year} kaufen · CHF ${PRICE_CHF}`} onPress={() => buy(year)} />
                  <Text style={{ color: t.muted, fontSize: 14, lineHeight: 20 }}>
                    Öffnet das Via-Portal des Bundes. {formatPlate(vehicle.plate)} liegt dann in der Zwischenablage zum
                    Einfügen.
                  </Text>
                  <Text style={{ color: t.muted, fontSize: 14, marginTop: 4 }}>Vignette {year} schon vorhanden?</Text>
                  {record}
                </View>
              );
            })}
          </Card>
        ) : (
          <Card>
            <StatusChip status={status} />
          </Card>
        )}

        {history.length > 0 ? (
          <>
            <SectionTitle>VERLAUF</SectionTitle>
            <Card>
              {history.map((v) => (
                <View key={v.id} style={styles.rowBetween}>
                  <Text style={{ color: t.ink, fontSize: 16, flex: 1 }}>
                    {v.year} · {v.kind === 'e' ? 'E-Vignette' : 'Klebevignette'}
                    <Text style={{ color: t.muted }}> · eingetragen {formatDate(v.purchasedOn)}</Text>
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Vignette ${v.year} entfernen`}
                    hitSlop={12}
                    onPress={() => store.deleteVignette(v.id)}>
                    <Text style={{ color: t.muted, fontSize: 15 }}>Entfernen</Text>
                  </Pressable>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <SectionTitle>TERMINE</SectionTitle>
        <Card>
          {appointments.map((a) => (
            <View key={a.id} style={styles.rowBetween}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: a.done }}
                accessibilityLabel={a.title}
                hitSlop={8}
                onPress={() => store.toggleAppointment(a.id)}
                style={[styles.check, { borderColor: a.done ? t.ok : t.muted, backgroundColor: a.done ? t.ok : 'transparent' }]}>
                {a.done ? <Text style={{ color: t.card, fontSize: 14, fontWeight: '800' }}>✓</Text> : null}
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: a.done ? t.muted : t.ink,
                    fontSize: 16,
                    textDecorationLine: a.done ? 'line-through' : 'none',
                  }}>
                  {a.title}
                </Text>
                <Text style={{ color: !a.done && a.due < today ? t.bad : t.muted, fontSize: 14 }}>
                  {formatDate(a.due)}
                  {!a.done && a.due < today ? ' · überfällig' : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${a.title} löschen`}
                hitSlop={12}
                onPress={() => store.deleteAppointment(a.id)}>
                <Text style={{ color: t.muted, fontSize: 15 }}>Löschen</Text>
              </Pressable>
            </View>
          ))}
          {appointments.length > 0 ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} /> : null}
          <Choice options={SUGGESTIONS.map((s) => ({ value: s, label: s }))} value={title} onChange={setTitle} />
          <Field label="Was" value={title} onChangeText={setTitle} placeholder="z.B. MFK" />
          <Field
            label="Fällig am"
            value={due}
            onChangeText={setDue}
            placeholder="TT.MM.JJJJ"
            keyboardType="numbers-and-punctuation"
          />
          {due.length >= 6 && !dueISO ? (
            <Text style={{ color: t.bad, fontSize: 14 }}>Datum bitte als TT.MM.JJJJ eingeben, z.B. 15.03.2027.</Text>
          ) : null}
          <Button label="Termin hinzufügen" variant="secondary" onPress={addAppointment} disabled={!title.trim() || !dueISO} />
        </Card>

        <View style={[styles.row, { marginTop: 16 }]}>
          <Button
            label="Bearbeiten"
            variant="secondary"
            onPress={() => router.push({ pathname: '/vehicle/form', params: { id: vehicle.id } })}
          />
          <Button
            label={confirmDelete ? 'Wirklich löschen?' : 'Fahrzeug löschen'}
            variant="danger"
            onPress={() => {
              if (!confirmDelete) return setConfirmDelete(true);
              store.deleteVehicle(vehicle.id);
              router.back();
            }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 48, width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  confirm: { borderRadius: 12, padding: 14, gap: 10 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
