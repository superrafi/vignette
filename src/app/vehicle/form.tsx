import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { Button, Choice, Field, Plate } from '@/components/ui';
import { VEHICLE_KINDS, formatPlate, normalizePlate, type VehicleKind } from '@/lib/domain';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function VehicleForm() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, saveVehicle } = useStore();
  const existing = state.vehicles.find((v) => v.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<VehicleKind>(existing?.kind ?? 'car');
  const [plate, setPlate] = useState(existing ? formatPlate(existing.plate) : '');
  const [needsVignette, setNeedsVignette] = useState(existing?.needsVignette ?? true);

  const valid = name.trim().length > 0 && normalizePlate(plate).length >= 2;

  const save = () => {
    saveVehicle({ id: existing?.id, name: name.trim(), kind, plate: formatPlate(plate), needsVignette });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 20, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="z.B. Familienauto" autoFocus={!existing} />
        <View style={{ gap: 6 }}>
          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>Art</Text>
          <Choice options={VEHICLE_KINDS} value={kind} onChange={setKind} />
        </View>
        <Field
          label="Kontrollschild"
          value={plate}
          onChangeText={setPlate}
          placeholder="ZH 123456"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        {normalizePlate(plate) ? <Plate plate={plate} size="lg" /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>Braucht eine Vignette</Text>
            <Text style={{ color: t.muted, fontSize: 14 }}>
              Ausschalten für Fahrzeuge, die nie auf Autobahnen fahren oder über 3,5 t wiegen.
            </Text>
          </View>
          <Switch value={needsVignette} onValueChange={setNeedsVignette} />
        </View>
        <Button label="Speichern" onPress={save} disabled={!valid} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
