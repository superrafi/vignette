import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_STATE,
  currentYear,
  formatPlate,
  parseDate,
  planNotifications,
  toISO,
  validYears,
  vignetteStatus,
  type Vehicle,
  type Vignette,
} from './domain.ts';

const car: Vehicle = { id: 'a', name: 'Golf', kind: 'car', plate: 'ZH 123456', needsVignette: true };
const e = (year: number, plate = 'zh123456'): Vignette => ({ id: `e${year}`, year, kind: 'e', plate, purchasedOn: '2026-01-01' });

test('gültige Jahrgänge', () => {
  assert.deepEqual(validYears('2026-06-15'), [2026]);
  assert.deepEqual(validYears('2026-11-30'), [2026]);
  assert.deepEqual(validYears('2026-12-01'), [2027, 2026]);
  assert.deepEqual(validYears('2027-01-31'), [2027, 2026]);
  assert.deepEqual(validYears('2027-02-01'), [2027]);
  assert.equal(currentYear('2026-12-01'), 2027);
});

test('Status im Jahresverlauf', () => {
  assert.equal(vignetteStatus(car, [], '2026-06-15').state, 'missing');
  assert.deepEqual(vignetteStatus(car, [e(2026)], '2026-06-15'), { state: 'ok', year: 2026, until: '2027-01-31' });
  assert.deepEqual(vignetteStatus(car, [e(2026)], '2026-12-01'), { state: 'expiring', year: 2027, until: '2027-01-31' });
  assert.equal(vignetteStatus(car, [e(2026)], '2027-02-01').state, 'missing');
  assert.equal(vignetteStatus(car, [e(2026), e(2027)], '2026-12-01').state, 'ok');
  assert.equal(vignetteStatus({ ...car, needsVignette: false }, [], '2026-06-15').state, 'notNeeded');
});

test('E-Vignette gilt fürs Schild, Klebevignette fürs Fahrzeug', () => {
  const second: Vehicle = { ...car, id: 'b', name: 'Oldtimer' };
  assert.equal(vignetteStatus(second, [e(2026)], '2026-06-15').state, 'ok');
  assert.equal(vignetteStatus(car, [e(2026, 'BE 1')], '2026-06-15').state, 'missing');
  const sticker: Vignette = { id: 's', year: 2026, kind: 'sticker', vehicleId: 'a', purchasedOn: '2026-01-01' };
  assert.equal(vignetteStatus(car, [sticker], '2026-06-15').state, 'ok');
  assert.equal(vignetteStatus(second, [sticker], '2026-06-15').state, 'missing');
});

test('Eingaben', () => {
  assert.equal(formatPlate('zh123456'), 'ZH 123456');
  assert.equal(formatPlate('ZH-12 U'), 'ZH 12U');
  assert.equal(parseDate('1.12.2026'), '2026-12-01');
  assert.equal(parseDate('01.12.26'), '2026-12-01');
  assert.equal(parseDate('31.02.2026'), null);
  assert.equal(parseDate('morgen'), null);
});

test('Erinnerungen', () => {
  const plan = (vignettes: Vignette[], now: string) =>
    planNotifications({ ...EMPTY_STATE, vehicles: [car], vignettes }, new Date(`${now}T12:00:00`)).map(
      (n) => `${toISO(n.at)} ${n.title}`,
    );
  assert.deepEqual(plan([e(2026)], '2026-06-15'), [
    '2026-12-01 Vignette 2027 erhältlich',
    '2027-01-10 Vignette 2027 fehlt noch',
    '2027-01-25 Vignette 2027 fehlt noch',
  ]);
  assert.deepEqual(plan([e(2026), e(2027)], '2026-12-05'), ['2027-12-01 Vignette 2028 erhältlich']);
  assert.deepEqual(plan([e(2026)], '2027-01-15'), [
    '2027-01-25 Vignette 2027 fehlt noch',
    '2027-12-01 Vignette 2028 erhältlich',
  ]);
  assert.deepEqual(planNotifications(EMPTY_STATE, new Date()), []);

  const withAppointment = planNotifications(
    { ...EMPTY_STATE, vehicles: [{ ...car, needsVignette: false }], appointments: [{ id: 't', vehicleId: 'a', title: 'MFK', due: '2026-07-01', done: false }] },
    new Date('2026-06-15T12:00:00'),
  );
  assert.deepEqual(withAppointment.map((n) => `${toISO(n.at)} ${n.title}`), ['2026-06-24 MFK in einer Woche', '2026-07-01 MFK heute']);
});
