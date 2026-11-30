# BulSU full program catalog for gradesim

Goal: the program picker on gradesim.bulsu.tools lists every BulSU program (main + external campuses), grouped by college. Programs without verified curricula show as "coming soon" (`available: false`); only curricula we can stand behind get `available: true`.

## Current state (verified 2026-12-01)

- `src/lib/data/programs-bulsu.json` exists (uncommitted) with exactly one program: `BSCE` (BS Computer Engineering, COE) — real `majorCourses` checklist, `available: true`.
- `src/lib/curriculum.ts` (uncommitted diff): imports `programs-bulsu.json`, `PROGRAMS = { ...BULSU_PROGRAMS }`, `COLLEGES` gained `COE`, `isNonGwaCourseCode` regex widened for `PE13`-style codes.
- Extension (`alab-gradesim`) builds checklists live from ALAB SMS `/enrollment/me`; the website currently only consumes grades via the bridge, not `curriculumData`.
- `importers.ts` validates `selectedProgram` against `UPLB_PROGRAMS` only — BulSU plan files/imports silently lose their program. **Bug, must fix.**
- `+page.svelte` `?program=` deep link only selects `PROGRAMS[program]?.available` — catalog entries stay unselectable via link (correct).
- `SiteHeader.svelte` picker already renders "name, coming soon" for `available: false`.

## Program source list (user-provided, authoritative names)

Main campus colleges: CAFA, CAL, CBEA, CCJE, CHTM, CICT, CIT, CLaw, CN, COE, CPTED, CS, CSER, CSSP, GS.
External campuses: Bustos, Meneses, Sarmiento, Hagonoy, San Rafael — each a flat program list (no college grouping inside; treat campus as the group).

Special case: BSCpE = BS Computer Engineering = existing `BSCE` entry. Keep code `BSCE` (don't break saved state / deep links / plan files).

## Code scheme

Stable, unique, human-readable. Main campus keeps short codes (`BSIT`, `BSBA-FM`, `BSED-ENG-MAND`); external campuses get a campus prefix (`BUSTOS-BSED`, `MEN-BSIT`, `SAR-BSN`, `HAG-BSHTM`). Where a name repeats across campuses the codes differ by prefix — collision-free by construction. Where main-campus names repeat across colleges (e.g. "Bachelor of Elementary Education" appears under CPTED only on main — verify while generating), suffix the college.

`curriculumCode` field: leave unset/empty for all catalog entries until we capture real ALAB SMS program codes. BSCE doesn't have one yet either — do not invent.

## Entry shape

```json
"BSIT": {
  "code": "BSIT",
  "name": "BS Information Technology",
  "college": "CICT",
  "collegeName": "College of Information and Communications Technology",
  "campus": "main",
  "available": false,
  "majorCourses": []
}
```

Optional `campus` field is new — add `campus?: 'main' | 'Bustos' | ...` to the `Program` interface. External-campus pseudo-colleges use codes `BUSTOS`, `MEN`, `SAR`, `HAG`, `SRR`(San Rafael — pick `SRR` or `SANRAFAEL`, decide in impl, document choice) mapped in `COLLEGES` to e.g. `'Bustos Campus'`.

For programs with enumerated specializations/majors in the source list (BSBA ×5, BIT ×11, BSEd majors, BS Math ×3, BSES ×2, BSED-TLE ×3): **separate entries per specialization** — matches how ALAB SMS treats curricula and keeps `available:false` entries cheap. Name format: "BS Business Administration — Financial Management".

## Work packages

### WP1 — Catalog data (agent: data)
Generate the full `programs-bulsu.json` from the source list. ~120 entries. Every entry `available:false` except existing `BSCE` (keep its checklist untouched). Emit a `docs/bulsu-programs.md` audit table (code → name → college → campus) for human review. Validate: unique codes, all `college` keys present in `COLLEGES`, JSON parses, entry count matches source list count.

### WP2 — Wiring fixes (agent: impl)
- `importers.ts`: validate `selectedProgram` against `PROGRAMS` (or `BULSU_PROGRAMS ∪ UPLB_PROGRAMS` for plan compat), not just `UPLB_PROGRAMS`. Same for `selectedTracks`/`selectedSpecializations` lookups.
- `curriculum.ts`: add all BulSU college + campus codes to `COLLEGES`; add `campus?: string` to `Program`; ensure `programsByCollege()` ordering puts main colleges then campuses (current impl sorts by college-name via `Object.entries(COLLEGES)` order — COLLEGES insertion order controls it; append campus codes last).
- Check `Summary.svelte`/`WhatIfTab.svelte`/`Wrapped.svelte` `available` guards still behave with 120 disabled entries.
- `+page.svelte`: no change needed (already gated on `available`).

### WP3 — Tests (agent: impl, same worktree as WP2 or sequential)
- New `curriculum-bulsu.test.ts`: every `BULSU_PROGRAMS` entry has unique code, non-empty name/collegeName, `college ∈ COLLEGES`, `available:false ⇒ majorCourses` empty-or-placeholder consistent, `BSCE` still `available:true` with non-empty `majorCourses`.
- Extend `importers.test.ts`: BulSU program code survives a backup round-trip.
- Run `npm run check && npm run lint && npm test && npm run build`. `test:e2e` if picker UI touched.

### WP4 — ALAB SMS program-code capture (manual, user-assisted)
Not agent work. To flip entries `available:true` we need per-program curricula. Path: extension's `alab-curriculum.js` already shapes `/enrollment/me` data into a Program entry — write a small export so a logged-in student's program becomes a `programs-bulsu.json` candidate automatically. Defer until at least one non-BSCE student volunteers, or until ALAB exposes a program catalog endpoint. Track in BACKLOG.md.

## Out of scope (this pass)
- Populating `majorCourses` for any program besides BSCE.
- Consuming `curriculumData` on the website (extension-side planner already handles it).
- Specialization-aware `specializations` field machinery — separate entries instead.
- The separate "curricula" SEO pages that deep-link `?program=` — only BSCE link works today; catalog expansion doesn't change that until curricula land.

## Risks
- **Code stability**: once students save plan files / localStorage keyed by code, renames break them. Mitigate: audit table reviewed before merge; codes derived mechanically from names.
- **Name ambiguity**: "Bachelor of Secondary Education Major in Science" vs "Bachelor of Science in Secondary Education Major in Science" (Sarmiento uses BS-prefixed names) — preserve source naming exactly; normalize only for code slugging.
- **available:false UX**: 120 disabled options in one `<select>` is heavy but native; verify mobile picker usability in e2e/manual check.
