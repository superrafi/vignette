import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EMPTY_STATE, normalizePlate, toISO, type AppState, type Appointment, type Vehicle } from './domain';
import { syncNotifications } from './notifications';

const KEY = 'vignette/state/v1';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

interface Store {
  state: AppState;
  loaded: boolean;
  today: string;
  saveVehicle(v: Omit<Vehicle, 'id'> & { id?: string }): string;
  deleteVehicle(id: string): void;
  addVignette(vehicle: Vehicle, year: number, kind: 'e' | 'sticker'): void;
  deleteVignette(id: string): void;
  addAppointment(a: Omit<Appointment, 'id' | 'done'>): void;
  toggleAppointment(id: string): void;
  deleteAppointment(id: string): void;
  setNotifications(on: boolean): void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...EMPTY_STATE, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    syncNotifications(state).catch(() => {});
  }, [state, loaded]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);

  const store = useMemo<Store>(
    () => ({
      state,
      loaded,
      today: toISO(new Date()),
      saveVehicle(v) {
        const id = v.id ?? newId();
        update((s) => ({
          ...s,
          vehicles: v.id ? s.vehicles.map((x) => (x.id === id ? { ...v, id } : x)) : [...s.vehicles, { ...v, id }],
        }));
        return id;
      },
      deleteVehicle(id) {
        update((s) => ({
          ...s,
          vehicles: s.vehicles.filter((v) => v.id !== id),
          vignettes: s.vignettes.filter((v) => v.vehicleId !== id),
          appointments: s.appointments.filter((a) => a.vehicleId !== id),
        }));
      },
      addVignette(vehicle, year, kind) {
        update((s) => ({
          ...s,
          vignettes: [
            ...s.vignettes,
            {
              id: newId(),
              year,
              kind,
              purchasedOn: toISO(new Date()),
              ...(kind === 'e' ? { plate: normalizePlate(vehicle.plate) } : { vehicleId: vehicle.id }),
            },
          ],
        }));
      },
      deleteVignette(id) {
        update((s) => ({ ...s, vignettes: s.vignettes.filter((v) => v.id !== id) }));
      },
      addAppointment(a) {
        update((s) => ({ ...s, appointments: [...s.appointments, { ...a, id: newId(), done: false }] }));
      },
      toggleAppointment(id) {
        update((s) => ({ ...s, appointments: s.appointments.map((a) => (a.id === id ? { ...a, done: !a.done } : a)) }));
      },
      deleteAppointment(id) {
        update((s) => ({ ...s, appointments: s.appointments.filter((a) => a.id !== id) }));
      },
      setNotifications(on) {
        update((s) => ({ ...s, notifications: on }));
      },
    }),
    [state, loaded, update],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider fehlt');
  return s;
}
