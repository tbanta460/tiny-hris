# Silverbranch: local UI prototype

This iteration explores the fantasy guild design in an interactive browser-local
prototype. It does not change the migrated C# game API or its PostgreSQL schema.
The primary routes now open the new guild UI; the old HR prototype is retained
at `/agency` and its existing legacy page routes.

## Structure

Every guild page has a dedicated container:

- `Containers/GuildDashboard/index.tsx` and `components/`
- `Containers/GuildRequests/index.tsx` and `components/`
- `Containers/GuildMembers/index.tsx` and `components/`
- `Containers/GuildMemberDetail/index.tsx` and `components/`
- `Containers/GuildRecruitment/index.tsx` and `components/`
- `Containers/GuildInstitutions/index.tsx` and `components/`
- `Containers/GuildInventory/index.tsx` and `components/`
- `Containers/GuildReports/index.tsx` and `components/`
- `Containers/GuildProfile/index.tsx` and `components/`

Shared presentation primitives live in `Components/GuildUI`; navigation, date,
Next Day confirmation and summaries in `Components/GuildShell`; the shared
institution service flow in `Components/GuildServiceDrawer`.
Route files are small entry points. Types live in `Types/guild.ts`, sample
fixtures in `Data/guildPrototype.ts`, browser interactions in
`Stores/useGuildPrototypeStore.ts`.

## Preview

Run `pnpm dev` and open its printed Local URL (normally http://localhost:3000).
Reuse an already running development server for this checkout rather than starting
a second one on a different port.
The demo begins on day 18 with six members, three applicants, an active expedition,
an academy student and an injured member. All names, prices, lore and progression
values are provisional. The interface is in Indonesian.

## Flows that can be tried

1. Filter/search the request board; read the main-story letter or a regular request.
2. Select available adventurers, compare team readiness and preparation cost, dispatch.
3. Inspect an NPC's stats, personal profile, skills, progression, history and equipment.
4. Enroll an available healthy member at the academy, or book Whitehaven treatment.
5. Recruit an applicant, consuming a guild slot and increasing daily upkeep.
6. Assign/return equipment or repair unassigned inventory through Ironroot.
7. Establish a partnership, expand the lodging, or rename the guild.
8. Review Next Day commitments, advance time, and read the resulting daily reports.

Saves persist under `silverbranch-ui-prototype-v1` in localStorage, separately
from old game data. Use the sidebar's **Panduan & skenario demo → Ulangi skenario
demo** to start over. A reset affects this prototype only.

## Deliberate prototype limits

- No new backend endpoints, account system, or server-side simulation is added.
- Mission results use a transparent readiness threshold; this is not a finished
  combat simulator. Upkeep, learning, injuries, trust and threat changes are samples.
- NPC class techniques and item bonuses are presentation data; equipment bonuses
  do not yet affect readiness. This is disclosed on the inventory page.
- Education completes after its scheduled days. Rank exams at 100 mastery succeed
  deterministically in this prototype; the actual exam system remains to be designed.
- There are three recruitment candidates; a procedural applicant arrival system,
  true historical trend series, and institution-specific course catalogs are pending.
- Monster pressure appears through requests and reports, not a territorial economy.
  A mana-disease system is not yet implemented.
- Main story requests have no deadline. The demo provides two sequential chapters;
  completing a chapter opens the next when present. Timed regular requests use a
  visible acceptance deadline; accepted expeditions can finish after it.

The guild facade is intentionally separate from HR domain models so the design
can be revised before deciding the future server-side game schema.

## Visual assets

The parchment/forest-green design uses locally authored SVG map art, guild crest,
and NPC portrait components. Cormorant Garamond is bundled as a local variable font
from the official Google Fonts repository; its OFL license is retained alongside
the font in `src/app/fonts/`. Existing Geist typography is retained for UI text.
