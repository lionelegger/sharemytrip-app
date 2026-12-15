# Share My Trip

Plan, map and budget a trip with friends. Each trip event (flight, hotel,
museum…) can be shared between some of the travellers, anyone can pay for it,
and the app works out what everyone still has to pay and who should refund whom.

A rewrite of the 2016 CakePHP project
([lionelegger/ShareMyTrip](https://github.com/lionelegger/ShareMyTrip)) for
iPhone, Android and the web from one codebase.

## Stack

- [Expo](https://expo.dev) (React Native + TypeScript), Expo Router: iOS, Android and web
- [Supabase](https://supabase.com): Postgres, auth, row-level security, realtime
- i18next + expo-localization: English by default, French included
- Vitest for the cost-sharing engine

## Project layout

| Path | What it holds |
| --- | --- |
| `src/app/` | Screens (every file is a route) |
| `src/domain/budget.ts` | Cost-sharing engine: payment status, shares, balances, who refunds whom |
| `src/i18n/` | Translations; add a language by adding a JSON file in `locales/` |
| `supabase/migrations/` | Database schema and access rules |

## Getting started

Needs Node.js 22 (arm64 on Apple Silicon).

1. Create a Supabase project, open **SQL Editor**, paste
   `supabase/migrations/20261215000000_init.sql` and run it.
2. Create a `.env.local` file at the root with the project's URL and
   publishable key (Project Settings → API Keys). Both are public by design;
   never put the secret key in the app.

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

3. Install and run:

```bash
npm install
npm run web        # web version at http://localhost:8081
npm start          # then scan the QR code with Expo Go on a phone
npm test           # cost-sharing engine tests
```

## Look

The design follows the original 2016 app: Open Sans Condensed
(`@expo-google-fonts/open-sans-condensed`), Bootstrap blue `#337ab7`, light grey pages
under a black navbar, and event types drawn with the
[map-icons](http://map-icons.com) font by Scott de Jonge (`assets/fonts/map-icons.ttf`,
SIL Open Font License). The palette and the five payment-status colours live in
`src/constants/theme.ts`; the type → glyph table in `src/domain/action-types.ts`.

## Exchange rates

When an event is priced in another currency than the trip's, the rate fills
itself from [Frankfurter](https://frankfurter.dev): European Central Bank
reference rates, free and without a key. It uses the rate of the event's start
day once that day has passed, otherwise the latest one. A rate typed by hand
(e.g. what the bank actually charged) is kept. Currencies the ECB does not
publish (about 30 are covered) are typed by hand.

## Map

The trip map is a [Leaflet](https://leafletjs.com) page with
[OpenStreetMap](https://www.openstreetmap.org/copyright) tiles (`src/lib/map-html.ts`),
shown in a web view in the app and an iframe on the web. Place fields search
[Photon](https://photon.komoot.io) (`src/lib/places.ts`). Both are free, need no key, and
are meant for moderate use: switch to a paid tile and geocoding provider before heavy traffic.

## Money

Amounts are integers in cents of the trip currency. A price or payment in
another currency stores its rate to the trip currency and is converted before
it reaches the engine.

## Roadmap

1. Connect Supabase: sign-in, trips, members, actions, payments
2. Trip screens: plan (timeline), budget, map
3. Invite friends by link
4. Record refunds from the "who refunds whom" list
5. Currency rates from an API; offline mode
6. Store releases with EAS
