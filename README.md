# Campus Routes

An intelligent **campus companion chatbot** for **Thapar Institute of Engineering
and Technology (TIET), Patiala** — navigation, timetable, attendance, fees,
faculty status and hostel help, all through one chat interface backed by an
interactive campus map.

> Inspired by the centralised "Campus OS" idea: one assistant that reads the
> mapping layer, the academic layer, and the residential layer, and answers in
> rich cards instead of plain text.

---

## Tech stack

| Layer      | Choice                                                    |
| ---------- | ------------------------------------------------------- |
| Framework  | Next.js 15 (App Router) + TypeScript                     |
| Styling    | TailwindCSS + shadcn/ui primitives + `next-themes`       |
| Database   | PostgreSQL / Supabase via Prisma ORM                     |
| Chatbot    | Vercel AI SDK (`ai`, `@ai-sdk/openai`) with tool-calling |
| Pathfinding| In-repo A\* over a campus walkway graph                  |

---

## Directory tree

```
CAMPUS ROUTES/
├── prisma/
│   ├── schema.prisma            # full data model (see "Schema" below)
│   └── seed.ts                  # buildings, rooms, hostels, demo student, timetable, fees
├── src/
│   ├── app/
│   │   ├── layout.tsx           # root layout, theme provider, header
│   │   ├── page.tsx             # split-screen Map + Chat workspace
│   │   ├── globals.css          # TIET palette (light/dark tokens)
│   │   ├── (app)/
│   │   │   └── dashboard/
│   │   │       └── page.tsx     # student dashboard (schedule/attendance/fees/alerts)
│   │   └── api/
│   │       ├── chat/route.ts             # streaming chatbot + tool calling
│   │       ├── locations/search/route.ts # room/building search + routing
│   │       ├── schedule/route.ts         # timetable with overrides
│   │       ├── faculty/status/route.ts   # "is professor X free now?"
│   │       └── hostels/complaints/route.ts # list / create complaint tickets
│   ├── components/
│   │   ├── chat/
│   │   │   ├── chat-panel.tsx    # useChat UI, suggestions, streaming
│   │   │   └── tool-cards.tsx    # rich card renderers per tool result
│   │   ├── map/campus-map.tsx    # SVG campus map + animated route highlight
│   │   ├── layout/
│   │   │   ├── campus-workspace.tsx  # desktop split / mobile tabs
│   │   │   └── site-header.tsx
│   │   ├── theme/                # provider + toggle
│   │   └── ui/                   # button, card, input, badge
│   ├── data/campus.ts           # static TIET model: buildings, rooms, hostels, walk graph
│   ├── lib/
│   │   ├── prisma.ts            # Prisma singleton
│   │   ├── auth.ts              # session shim (swap for NextAuth/Supabase Auth)
│   │   ├── pathfinding.ts       # A* router + fuzzy place resolver
│   │   ├── utils.ts             # cn(), time/date/currency helpers
│   │   └── ai/
│   │       ├── model.ts         # LLM provider config
│   │       ├── system-prompt.ts # persona + guardrails
│   │       └── tools.ts         # 14 function-calling tools over Prisma + pathfinder
│   └── types/
├── .env.example
├── components.json
├── next.config.mjs
├── tailwind.config.ts
└── package.json
```

---

## Database schema (Prisma)

Core tables in `prisma/schema.prisma`:

- **Identity** — `User`, `Student`, `Faculty`, `Staff`
- **Academic org** — `Department`, `Program`, `Batch`, `Course`, `CourseOffering`, `Enrollment`
- **Mapping** — `Building`, `Room` (classrooms, LTs, labs, faculty cabins), `MapNode`, `MapEdge` (walkway graph for A\*)
- **Schedule** — `ScheduleSlot` (recurring), `SessionOverride` (one-off cancellation / venue change), `AcademicCalendarEvent`
- **Attendance & marks** — `AttendanceRecord`, `MarkRecord`, `SemesterResult` (CGPA tracking)
- **Financials** — `FeeStructure`, `FeeInvoice`, `Payment`
- **Residential** — `Hostel`, `HostelRoom`, `WardenAssignment` (chief warden / warden / caretaker + shifts), `Complaint`, `ComplaintUpdate`
- **Assistant** — `Alert` (proactive notifications), `ChatThread`, `ChatMessage` (conversation memory)

---

## API routes

| Method | Route                          | Purpose                                             |
| ------ | ------------------------------ | -------------------------------------------------- |
| POST   | `/api/chat`                    | Streaming assistant reply with campus tool-calling |
| GET    | `/api/suggest?q=`              | Query-box autocomplete (places, faculty, hostels, intents) |
| GET    | `/api/locations/search?q=`     | Search rooms + buildings                            |
| GET    | `/api/locations/search?from=&to=` | Route: internal Mapper on-campus, Google Maps fallback off-campus |
| GET    | `/api/schedule?day=`           | Student timetable (`today` \| `MON..SUN` \| `week`) |
| GET    | `/api/faculty/status?name=`    | Is a professor free now? current class + cabin     |
| GET    | `/api/faculty/status?q=`       | Directory search                                    |
| GET    | `/api/hostels/complaints`      | List the user's complaint tickets                   |
| POST   | `/api/hostels/complaints`      | File a hostel complaint                             |

### Query box: autocomplete + auto-answers

- As you type, `/api/suggest` returns matching rooms, blocks, faculty, hostels
  and ready-made questions; arrow keys + Enter (or a tap) pick one.
- Picking a suggestion **auto-sends** it — the answer is generated immediately,
  rendered as a rich card, and the map updates (route highlight / building
  focus / Google view).
- Quick-action chips (Directions, Next class, Attendance, Fees, Hostel, Find a
  room) one-tap common intents.

### Navigation: Mapper first, Google Maps fallback

`get_directions` / `/api/locations/search`:

- **Both endpoints on campus** → internal A\* "Mapper" (SVG route highlight).
- **Anything else** (railway station, airport, a Patiala address) →
  **Google Maps API** for accuracy. Live steps/distance/ETA need
  `GOOGLE_MAPS_API_KEY`; without it you still get a working
  `google.com/maps` deep link. The map pane embeds Google Maps when
  `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set, and has a Campus/Google toggle.
- `search_place` locates non-campus places via Google Places.

### Chatbot tools (`src/lib/ai/tools.ts`)

`find_location`, `get_directions`, `list_buildings`, `get_timetable`,
`get_next_class`, `get_attendance`, `get_academics`, `get_academic_calendar`,
`get_fees`, `find_faculty`, `is_faculty_free`, `get_hostel_info`,
`file_hostel_complaint`, `get_my_complaints`.

---

## Getting started

```bash
npm install

cp .env.example .env
# set DATABASE_URL / DIRECT_URL (Postgres or Supabase) and OPENAI_API_KEY

npm run db:push      # create tables
npm run db:seed      # load campus model + demo student (roll 102303001)

npm run dev          # http://localhost:3000
```

- **/** — split-screen Map + Chat (tabbed on mobile).
- **/dashboard** — the demo student's schedule, attendance, fees and alerts.

The chat assistant answers navigation questions from the static campus model
even with no database; timetable / attendance / fees / faculty / hostel tools
need `db:push` + `db:seed`.

## Deploy on Render

The root `render.yaml` Blueprint defines the website, the map service and one
PostgreSQL database.

1. In Render choose **New > Blueprint**, pick this repository and the branch to deploy.
2. Enter `OPENAI_API_KEY` (your NVIDIA API key) and `MAP_API_URL`
   (`https://campus-routes-tiet-map.onrender.com`).
3. After the first deploy, open the map service and check its real address. If it
   differs, correct `MAP_API_URL` on `campus-routes` and **rebuild**.

On start, the website creates its tables in the `app` schema and the map service
loads the map data into `public`. No demo data is seeded.

Free-plan limits: services sleep after 15 idle minutes (about a minute to wake),
the database expires 30 days after creation, and uploaded attachments are lost on
every restart. The app has **no login**: all visitors share one profile, so do not
enter real personal data on a public deployment.

### Try these

- "Where is LT-102?"
- "Directions from Hostel J to C-Block"
- "Is Dr. Sharma free right now?"
- "What's my attendance?"
- "Show my fee dues"
- "Hostel J warden contact"
- "Raise a Wi-Fi complaint for Hostel J"

---

## Notes & next steps

- `src/lib/auth.ts` is a dev shim that resolves to the seeded demo student.
  Replace with NextAuth or Supabase Auth and pass the real user id into the
  chat route and API handlers.
- Campus coordinates in `src/data/campus.ts` are an approximate teaching model.
  Replace with surveyed data / a real GeoJSON floor-plan layer before
  production.
- Financials are **read-only** by design — the assistant never processes a
  payment.
- Add a background job (cron / queue) that materialises `Alert` rows from
  `SessionOverride`, low attendance and fee deadlines for true "live alerts".
