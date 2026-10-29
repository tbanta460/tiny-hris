# C# → Next.js migration

`TinyHrisApi` is no longer needed to run the application. The original repository
and its SQLite database are untouched. This project starts with a fresh database.

## Model mapping

The ten game entities keep all scalar fields, enum values, and foreign-key relationships:

| C# / EF entity | PostgreSQL table | TypeScript |
| --- | --- | --- |
| Player | Players | Player |
| CompanyOffering | CompanyOfferings | CompanyOffering |
| ClientContract | ClientContracts | ClientContract |
| ClientCompany | ClientCompanies | ClientCompany |
| ContractEmployee | ContractEmployees | ContractEmployee |
| ContractQuest | ContractQuests | ContractQuest |
| AttendanceRecord | AttendanceRecords | AttendanceRecord |
| PayrollComponent | PayrollComponents | PayrollComponent |
| EmployeePayroll | EmployeePayrolls | EmployeePayroll |
| EmployeePayrollComponent | EmployeePayrollComponents | EmployeePayrollComponent |

Types: `src/server/game/models.ts`. Versioned schema: `src/server/db/migrations.ts`.
Tables retain EF names; columns use lower camel case to match the ASP.NET JSON API.
DateTime maps to TIMESTAMPTZ, TimeOnly to TIME, integer enums to INTEGER, and
payload JSON fields stay TEXT (not a new interpretation of those payloads).

`PlayerSessions` and `SchemaMigrations` are infrastructure tables added for browser
save isolation and versioned database upgrades, not changes to the game entities.
Database uniqueness additionally enforces one active contract per player and one
attendance record per employee/day. Mutations lock the player row inside a transaction.

## Existing endpoints

All eight original game endpoint paths remain, now served from `src/app/api/[...path]/route.ts`:

| Method | Path |
| --- | --- |
| GET | /api/players/:playerId |
| POST | /api/players/:playerId/company-offerings/generate |
| GET | /api/company-offerings |
| GET | /api/company-offerings/:id |
| POST | /api/company-offerings/:id/take-contract |
| POST | /api/contracts/:id/attendance/generate-day?day=1 |
| GET | /api/contracts/:id/attendance?day=1 |
| POST | /api/attendance-records/:id/review |

Review body: `{ "reviewStatus": "Approved", "notes": "Checked" }`.
`Rejected` and `NeedsCorrection` are also supported. PascalCase property names are
accepted as in ASP.NET's case-insensitive body binding. Invalid numeric enum values
are rejected. Known numeric enum response values match the C# API.

Responses retain original properties; some include additional persisted model fields.
`GET /api/company-offerings` still returns its original four-field list shape,
but is now scoped to the session player rather than exposing all players' offerings.

New integration endpoints:

- POST /api/game/session — create/resume a browser save and set an HttpOnly cookie.
- GET /api/game — complete state for the current browser save.
- GET /api/contracts/:id/payroll/preview?day=1 — expose the previously internal payroll calculation.

All resource endpoints require the browser session cookie and check ownership.
This intentionally closes the C# API's lack of authorization. Cross-origin browser
writes are rejected. Set APP_ORIGIN to the public HTTPS origin behind a reverse proxy.

## Preserved behavior

- System.Random(int) compatibility algorithm and unchecked signed 32-bit seed hash.
- The four original JSON pools are copied unchanged, including PascalCase quest templates.
- Same generation order, probabilities, ranges, stat modifiers and C# integer truncation.
- Two main quests, optional side/request quests, and conditional payroll components.
- Repeating daily offering generation returns the same stored offerings.
- Accepting an offer creates a company, contract, employees, quests and components atomically.
- Contract duration uses real UTC start/end timestamps, as in C#; it does not introduce
  a new turn-based clock. The player's seeded calendar stays at 1 January 2026 until
  a future gameplay feature changes it. An explicit attendance day may be selected.
- Attendance defaults to the current UTC contract day and rejects duplicate generation.
- Approved/rejected reviews advance every in-progress Attendance-category quest.
  NeedsCorrection does not advance quests, and a reviewed row cannot be reviewed again.
- Payroll adds all active Additional/Seasonal components and applies every active
  Deduction component to Late/Absent/EarlyLeave/MissingClockOut attendance. It does
  not interpret component names or quest payloads as extra business rules.
- Payroll generation is a preview, as the C# service returned objects without saving them.
  There is no invented salary payout or automatic deduction from OfficeCash.

## UI and unfinished original features

The existing routes, visual components, responsive shell and language switch remain.
Their default content now uses database-backed contracts, employees, attendance,
reviews, quests and payroll preview. Employee detail uses real employee IDs.
Company Progress is enabled. Recruitment currently represents company contract
selection; there was no C# applicant-hiring API to migrate.

Old mock containers and data are kept as design references, but page entry points
no longer use them. The old player clock-in/daily reward, event-choice widgets,
applicant hiring, employee edit/support requests, quest reward payout, contract
completion, and next-day progression do not have equivalent implemented C# flows.
They are not silently implemented with new game rules in this migration. Only
the original attendance quest evaluation is executable; other quest templates
are generated and stored but await their evaluators, just like the old backend.

## Public release boundary

Saves are anonymous and linked to a one-year browser cookie. Clearing cookies,
switching browsers or losing the device means losing access to that save; the data
remains in the database. No account recovery, account login, or registration is added.
Configure reverse-proxy request/rate limits before an unrestricted public launch
(especially session creation), and configure database backups. The migration does
not publish the app or provision a paid server.

## Validation

`pnpm test` checks the seeded RNG, generators, transactional game flow, duplicate
requests, ownership, quest review behavior, payroll arithmetic, HTTP session flow
and invalid requests against the embedded PostgreSQL engine. Production PostgreSQL
uses the same parameterized SQL and migrations through node-postgres.
