# Vignette

App für iPhone und Android: zeigt für jedes Fahrzeug, ob die Schweizer Autobahnvignette vorhanden ist, und führt zum Kauf der E-Vignette im Via-Portal des Bundes.

## Was die App kann

- Fahrzeuge mit Kontrollschild erfassen (Auto, Motorrad, Anhänger, Wohnmobil).
- Übersicht: Bei welchen Fahrzeugen fehlt die Vignette des aktuellen Jahrgangs?
- E-Vignette kaufen: öffnet <https://via.admin.ch/shop/config/evignette> in der App, das Kontrollschild liegt in der Zwischenablage. Danach fragt die App, ob der Kauf geklappt hat, und trägt ihn ein.
- Vorhandene E-Vignetten und Klebevignetten von Hand eintragen.
- Termine pro Fahrzeug (MFK, Service, Reifenwechsel, Versicherung).
- Erinnerungen: am 1. Dezember, im Januar bei fehlender Vignette, vor Terminen.

Alle Daten liegen nur auf dem Gerät.

## Regeln, die die App kennt

- Die Vignette des Jahres J gilt vom 1. Dezember J−1 bis 31. Januar J+1.
- Die E-Vignette gehört zum Kontrollschild. Bei Wechselschildern deckt sie alle Fahrzeuge mit diesem Schild.
- Die Klebevignette gehört zum Fahrzeug.

## Grenzen

Das Via-Portal hat keine öffentliche Schnittstelle. Die App kann deshalb weder selbst kaufen noch abfragen, ob für ein Schild schon eine E-Vignette besteht. Der Status in der App ist das, was du eingetragen hast.

## Entwickeln

```bash
npm install
npx expo start
```

Den QR-Code mit der App «Expo Go» scannen. Für Erinnerungen auf Android braucht es einen Development Build (`npx expo run:android` oder EAS Build).

```bash
npm test
npm run typecheck
```

Die Fachlogik steht in `src/lib/domain.ts`, die Screens in `src/app/`.
