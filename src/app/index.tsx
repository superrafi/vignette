import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, Plate, SectionTitle, StatusChip } from '@/components/ui';
import { currentYear, formatDate, validFrom, validUntil, vignetteStatus } from '@/lib/domain';
import { notificationsSupported, requestNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function Overview() {
  const t = useTheme();
  const { state, loaded, today, setNotifications } = useStore();
  if (!loaded) return null;

  const year = currentYear(today);
  const rows = state.vehicles.map((v) => ({ vehicle: v, status: vignetteStatus(v, state.vignettes, today) }));
  const needing = rows.filter((r) => r.status.state !== 'notNeeded');
  const done = needing.filter((r) => r.status.state === 'ok').length;
  const open = needing.length - done;

  const upcoming = state.appointments
    .filter((a) => !a.done)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 4);

  const toggleNotifications = async (on: boolean) => {
    setNotifications(on && (await requestNotificationPermission()));
  };

  if (state.vehicles.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: t.bg }]}>
        <Text style={[styles.h1, { color: t.ink }]}>Vignette {year}</Text>
        <Text style={[styles.lead, { color: t.muted }]}>
          Erfasse deine Fahrzeuge, dann siehst du auf einen Blick, für welche die Vignette noch fehlt.
        </Text>
        <Button label="Erstes Fahrzeug erfassen" onPress={() => router.push('/vehicle/form')} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card>
        <Text style={[styles.h1, { color: t.ink }]}>Vignette {year}</Text>
        {needing.length > 0 ? (
          <>
            <Text style={[styles.lead, { color: open ? t.bad : t.ok }]}>
              {open === 0
                ? 'Alle Fahrzeuge haben die Vignette.'
                : open === 1
                  ? 'Bei 1 Fahrzeug fehlt sie noch.'
                  : `Bei ${open} Fahrzeugen fehlt sie noch.`}
            </Text>
            <View style={styles.bar} accessibilityLabel={`${done} von ${needing.length} erledigt`}>
              {needing.map((r) => (
                <View
                  key={r.vehicle.id}
                  style={[styles.barPart, { backgroundColor: r.status.state === 'ok' ? t.ok : t.line }]}
                />
              ))}
            </View>
          </>
        ) : null}
        <Text style={{ color: t.muted, fontSize: 14 }}>
          Gültig {formatDate(validFrom(year))} bis {formatDate(validUntil(year))}
        </Text>
      </Card>

      <SectionTitle>FAHRZEUGE</SectionTitle>
      {rows.map(({ vehicle, status }) => (
        <Pressable
          key={vehicle.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/vehicle/[id]', params: { id: vehicle.id } })}
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
          <Card>
            <View style={styles.rowBetween}>
              <Text style={[styles.name, { color: t.ink }]} numberOfLines={1}>
                {vehicle.name}
              </Text>
              <Plate plate={vehicle.plate} />
            </View>
            <StatusChip status={status} />
          </Card>
        </Pressable>
      ))}
      <Button label="Fahrzeug hinzufügen" variant="secondary" onPress={() => router.push('/vehicle/form')} />

      {upcoming.length > 0 ? (
        <>
          <SectionTitle>NÄCHSTE TERMINE</SectionTitle>
          <Card>
            {upcoming.map((a) => (
              <View key={a.id} style={styles.rowBetween}>
                <Text style={{ color: t.ink, fontSize: 16, flex: 1 }} numberOfLines={1}>
                  {a.title} · {state.vehicles.find((v) => v.id === a.vehicleId)?.name}
                </Text>
                <Text style={{ color: a.due < today ? t.bad : t.muted, fontSize: 15, fontVariant: ['tabular-nums'] }}>
                  {formatDate(a.due)}
                </Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {notificationsSupported ? (
        <Card style={{ marginTop: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>Erinnerungen</Text>
              <Text style={{ color: t.muted, fontSize: 14 }}>
                Am 1. Dezember, im Januar bei fehlender Vignette und vor Terminen.
              </Text>
            </View>
            <Switch value={state.notifications} onValueChange={toggleNotifications} />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 48, width: '100%', maxWidth: 560, alignSelf: 'center' },
  empty: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', width: '100%', maxWidth: 560, alignSelf: 'center' },
  h1: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  lead: { fontSize: 17, lineHeight: 24, fontWeight: '500' },
  name: { fontSize: 18, fontWeight: '700', flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  bar: { flexDirection: 'row', gap: 4 },
  barPart: { flex: 1, height: 6, borderRadius: 3 },
});
