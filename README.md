# MH4U Database

A fast, bilingual (French / English) database for **Monster Hunter 4 Ultimate**, built as an installable
Progressive Web App. It works on phones, tablets and desktops, and keeps working offline once loaded.

> Unofficial fan project, free and non-commercial. Monster Hunter, its names, data, icons and maps are the
> property of CAPCOM CO., LTD. This project is not affiliated with or endorsed by Capcom.

## Features

- **Global search** (`Ctrl K` or `/`): monsters, items, quests, weapons, armor, decorations, skills and
  locations, in French and English at once, accents optional.
- **Monsters**: weaknesses per state, rewards by rank and condition, hitzones, habitats, quests, status thresholds.
- **Items**: where to get them (monsters, gathering, quest rewards, combining, trades) and what they are used for
  (combining, weapons, armor, decorations).
- **Quests**: hubs, stars, key and urgent quests, objectives, rewards, prerequisites and unlocks.
- **Gear**: weapon upgrade trees per class, sharpness, class-specific data (notes, phials, shelling, kinsect, ammo),
  armor and decorations with their skills, skill pages listing every source of points.
- **Set builder**: pick a weapon (or just its slots), five armor pieces and your talisman, set decorations,
  and see the activated skills, the points per piece (Torso Up included), defense and resistances. The build
  is kept in the link, so it can be shared, and the last one is restored on the next visit.
- **Set search**: choose the wanted skills, weapon slots, talisman and highest rarity, and get the armor sets
  with their decorations that activate all of them. The search runs in a web worker
  (`src/features/builder/set-search.ts`): pieces are reduced to their best trade-offs, and an exact
  "can the remaining slots still reach the goal" test prunes dead branches; it stops after 20 seconds at most.
- **Village**: hunting horn melodies by note set, canteen combos, Wyporium and Veggie Elder trades.
- Filters are kept in the URL, so a filtered list can be shared as a link.
- Dark and light themes, reduced motion respected, keyboard navigation.

## Getting started

Requirements: [Bun](https://bun.sh) 1.4 or later. Python 3 is only needed to refill the French catalog.

```bash
bun install
bun run dev        # http://localhost:5173
```

Other scripts:

| Script | What it does |
| --- | --- |
| `bun run build` | Typecheck, then production build in `dist/` (service worker included) |
| `bun run preview` | Serve the production build locally |
| `bun run typecheck` | Typecheck the app and the data scripts |
| `bun run test` | Unit tests (Vitest) |
| `bun run i18n:extract` | Extract UI strings into `src/locales/*/messages.po` |
| `bun run i18n:fr` | Fill missing French strings from `scripts/i18n/fill-fr-catalog.py` |

To serve from a sub-folder (GitHub Pages project site), build with `BASE_PATH=/<repo-name>/ bun run build`.

## Data pipeline

The generated files in `public/data/` and `public/img/` are committed, so the app builds without the pipeline.
To regenerate them:

```bash
bun run data:all
```

which runs, in order:

1. `data:sources`: sparse-clones the MH4U Database Android app at a pinned commit, extracts `mh4u.db`
   and checks its SHA-256; downloads monster-hunter-DB at a pinned commit. Everything goes to `sources/`
   (git-ignored).
2. `data:kiranico`: reads the English and French quest lists from Kiranico (cached, rate-limited) and aligns
   them with the database quests to get French quest names and goals. Also reads the kinsect type and levels
   of the Insect Glaives, which the database lacks.
3. `data:build`: turns the SQLite database into compact JSON files (`public/data/`), with integrity checks.
   French text is stored only when it differs from English.
4. `data:images`: converts the icons to WebP (64 px for items and gear, 128 px for monsters, 1000 px for maps)
   and checks that every icon referenced by the data exists.

Coverage notes: every icon referenced by the data is present except the three Fatalis monsters, which have no
icon in the sources. Some text has no French source and falls back to English: item
descriptions, horn melody effects, Felyne skills and part of the event quests.

## Architecture

```
scripts/            Data pipeline (Bun + bun:sqlite + sharp), with unit tests for the parsers
src/
  app/              Router, layout (sidebar on desktop, bottom tabs + sheet on phones), errors
  components/       Shared UI: lists, tables, badges, entity links, controls
  data/             Data schema (shared with the pipeline), loading and lookup selectors
  features/         One folder per section: monsters, items, quests, weapons, armor, ...
  i18n/             Lingui setup, labels for game vocabularies, French/English text helpers
  lib/              Search, preferences, formatting, URL state hooks
  locales/          Lingui catalogs (en source, fr translation)
```

- **React 19 + React Router** (data mode, one lazy chunk per page). A page's data files start downloading in
  parallel with its code; components read them with `use()` and Suspense.
- **Data**: immutable JSON files loaded once per session and memoised lookups (`derived()`); high-volume
  relations are stored as tuples to keep the files small (about 650 KB gzipped in total).
- **Offline**: `vite-plugin-pwa` precaches the app and every data file; icons are cached on first display,
  or all at once from the settings page.
- **i18n**: [Lingui](https://lingui.dev/) for the interface; game text comes from the data in both languages.
- **Styling**: Tailwind CSS v4 with CSS variables for both themes, Geist fonts, Phosphor icons.

## Contributing and deployment

- Work happens on `dev` (or a feature branch) and reaches `main` only through a pull request. `main` is
  protected: no direct push, no force push, one approving review and the `Checks (typecheck, tests, build)`
  CI job ([ci.yml](.github/workflows/ci.yml)) are required.
- Every merge into `main` runs [deploy.yml](.github/workflows/deploy.yml): the app is built, uploaded to the
  server in `releases/<commit>` and made live by switching the `current` symlink. The three latest releases
  are kept; to roll back, point `current` at an older one.
- The site is static, so nginx serves it directly (no Node process): see
  [deploy/nginx/mh4u-database.conf](deploy/nginx/mh4u-database.conf) for its cache rules.
- The workflow needs three repository secrets: `SSH_HOST`, `SSH_USER` and `SSH_PRIVATE_KEY`.

## Credits

- [MonsterHunter4UDatabase](https://github.com/gatheringhallstudios/MonsterHunter4UDatabase)
  (DavianCorp / Gathering Hall Studios, MIT): game data and icons.
- [monster-hunter-DB](https://github.com/CrimsonNynja/monster-hunter-DB) (CrimsonNynja, MIT): monster species,
  notes and danger.
- [Kiranico](https://kiranico.com/en/mh4u): French quest names and objectives, Insect Glaive kinsects.
- [Geist](https://vercel.com/font) (SIL OFL 1.1) and [Phosphor Icons](https://phosphoricons.com/) (MIT).

Full license texts are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

The code is released under the [MIT License](LICENSE). It covers the code only, not the game data, names,
icons or maps, which remain the property of CAPCOM CO., LTD. (see above).
