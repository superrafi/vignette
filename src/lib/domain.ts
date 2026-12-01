// Fachlogik ohne Abhängigkeiten: Fahrzeuge, Vignetten, Termine, Erinnerungen.
// Datumswerte sind lokale Kalendertage im Format 'YYYY-MM-DD'.

export type VehicleKind = 'car' | 'motorcycle' | 'trailer' | 'camper' | 'other';

export const VEHICLE_KINDS: { value: VehicleKind; label: string }[] = [
  { value: 'car', label: 'Auto' },
  { value: 'motorcycle', label: 'Motorrad' },
  { value: 'trailer', label: 'Anhänger' },
  { value: 'camper', label: 'Wohnmobil' },
  { value: 'other', label: 'Anderes' },
];

export interface Vehicle {
  id: string;
  name: string;
  kind: VehicleKind;
  plate: string;
  /** false z.B. für Fahrzeuge, die nie auf die Autobahn kommen */
  needsVignette: boolean;
}

/**
 * Die E-Vignette ist ans Kontrollschild gebunden (deckt bei Wechselschildern
 * alle Fahrzeuge mit diesem Schild), die Klebevignette ans Fahrzeug.
 */
export interface Vignette {
  id: string;
  year: number;
  kind: 'e' | 'sticker';
  plate?: string;
  vehicleId?: string;
  purchasedOn: string;
}

export interface Appointment {
  id: string;
  vehicleId: string;
  title: string;
  due: string;
  done: boolean;
}

export interface AppState {
  vehicles: Vehicle[];
  vignettes: Vignette[];
  appointments: Appointment[];
  notifications: boolean;
}

export const EMPTY_STATE: AppState = { vehicles: [], vignettes: [], appointments: [], notifications: false };

export const SHOP_URL = 'https://via.admin.ch/shop/config/evignette';
export const PRICE_CHF = 40;

// ---------- Datum ----------

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(iso: string, hour = 0): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, hour);
}

export function addDays(iso: string, days: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** '2026-12-01' -> '01.12.2026' */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** '1.12.2026' oder '01.12.26' -> '2026-12-01'; null wenn ungültig */
export function parseDate(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return toISO(d);
}

// ---------- Kontrollschild ----------

export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** 'zh123456' -> 'ZH 123456' */
export function formatPlate(plate: string): string {
  const n = normalizePlate(plate);
  const m = n.match(/^([A-Z]{1,3})(\d.*)$/);
  return m ? `${m[1]} ${m[2]}` : n;
}

// ---------- Vignette ----------

/** Die Vignette des Jahres Y gilt vom 1. Dezember Y-1 bis 31. Januar Y+1. */
export const validFrom = (year: number) => `${year - 1}-12-01`;
export const validUntil = (year: number) => `${year + 1}-01-31`;

/** Jahrgänge, die an diesem Tag gültig sind, neuster zuerst. */
export function validYears(today: string): number[] {
  const y = Number(today.slice(0, 4));
  return [y + 1, y, y - 1].filter((v) => validFrom(v) <= today && today <= validUntil(v));
}

/** Neuster Jahrgang, der an diesem Tag gilt (ab 1. Dezember das Folgejahr). */
export const currentYear = (today: string) => validYears(today)[0];

export function coveringVignette(vehicle: Vehicle, vignettes: Vignette[], year: number): Vignette | undefined {
  const plate = normalizePlate(vehicle.plate);
  return vignettes.find(
    (v) =>
      v.year === year &&
      (v.kind === 'e' ? !!plate && normalizePlate(v.plate ?? '') === plate : v.vehicleId === vehicle.id),
  );
}

export type VignetteStatus =
  | { state: 'notNeeded' }
  | { state: 'ok'; year: number; until: string }
  /** Nur der alte Jahrgang ist vorhanden (Dezember/Januar). */
  | { state: 'expiring'; year: number; until: string }
  | { state: 'missing'; year: number };

export function vignetteStatus(vehicle: Vehicle, vignettes: Vignette[], today: string): VignetteStatus {
  if (!vehicle.needsVignette) return { state: 'notNeeded' };
  const [newest, ...older] = validYears(today);
  if (coveringVignette(vehicle, vignettes, newest)) return { state: 'ok', year: newest, until: validUntil(newest) };
  const old = older.find((y) => coveringVignette(vehicle, vignettes, y));
  if (old !== undefined) return { state: 'expiring', year: newest, until: validUntil(old) };
  return { state: 'missing', year: newest };
}

// ---------- Erinnerungen ----------

export interface PlannedNotification {
  at: Date;
  title: string;
  body: string;
}

/** Alle anstehenden Benachrichtigungen, jeweils um 9 Uhr. Wird bei jeder Änderung neu berechnet. */
export function planNotifications(state: AppState, now: Date): PlannedNotification[] {
  const today = toISO(now);
  const y = now.getFullYear();
  const out: PlannedNotification[] = [];
  const add = (day: string, title: string, body: string) => {
    const at = fromISO(day, 9);
    if (at > now) out.push({ at, title, body });
  };

  const needing = state.vehicles.filter((v) => v.needsVignette);
  if (needing.length > 0) {
    // Verkaufsstart des nächsten Jahrgangs
    const saleYear = today < `${y}-12-01` ? y + 1 : y + 2;
    add(
      validFrom(saleYear),
      `Vignette ${saleYear} erhältlich`,
      `Ab heute gilt die Vignette ${saleYear}. Die Vignette ${saleYear - 1} läuft am 31. Januar ab.`,
    );

    // Vor dem nächsten 31. Januar: Fahrzeuge ohne den dann nötigen Jahrgang
    const target = today <= `${y}-01-31` ? y : y + 1;
    const missing = needing.filter((v) => !coveringVignette(v, state.vignettes, target));
    if (missing.length > 0) {
      const names = missing.map((v) => v.name).join(', ');
      const body = `Ohne Vignette ${target}: ${names}. Die Vignette ${target - 1} gilt nur noch bis 31. Januar.`;
      add(`${target}-01-10`, `Vignette ${target} fehlt noch`, body);
      add(`${target}-01-25`, `Vignette ${target} fehlt noch`, body);
    }
  }

  for (const a of state.appointments) {
    if (a.done) continue;
    const name = state.vehicles.find((v) => v.id === a.vehicleId)?.name;
    if (!name) continue;
    add(addDays(a.due, -7), `${a.title} in einer Woche`, `${name}: fällig am ${formatDate(a.due)}`);
    add(a.due, `${a.title} heute`, `${name}: fällig am ${formatDate(a.due)}`);
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
