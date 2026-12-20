# Rajdhani Hotel — Front Desk

A web-based hotel check-in / check-out dashboard built with **Next.js 15** (App Router + Tailwind CSS), storing all data as a JSON file inside a **GitHub repository** via the GitHub Contents API.

## Features

- **New check-in entry** with all fields: Room Number, Customer Name, ID Number, Phone Number, Relation (mandatory), Check-In Time, Check-Out Time, Address, Companion.
- **Booking status**: `Stayed In` while the guest is in the room, `Checked Out` once they leave.
- **Live room availability** grid: Available / Occupied / Overdue, with guest name and checkout time.
- **Dashboard stats**: total rooms, occupied, available, today's check-ins, today's check-outs, overdue.
- **Date-wise records**: filter bookings by check-in date, status, or search (guest, room, phone, ID).
- **Edit any booking** — every change is written to an audit log inside the record.
- **Check-out** frees the room immediately.
- **Data is never deleted**: there is no delete endpoint (`DELETE` returns `405`). Records can only be **created or modified**. Every save is a new commit in the data repository, so the full history is preserved forever.
- Double check-in into an occupied room is blocked (`409`).

## Data model

```json
{
  "bookings": [
    {
      "id": "uuid",
      "roomNumber": "101",
      "customerName": "Ram Bahadur",
      "idNumber": "12-34-56789",
      "phoneNumber": "9800000001",
      "address": "Kathmandu",
      "relation": "Husband",
      "companion": "Sita",
      "checkInTime": "2026-12-20T04:15:00.000Z",
      "checkOutTime": null,
      "status": "checked-in",
      "createdAt": "...",
      "updatedAt": "...",
      "history": [{ "at": "...", "action": "created", "note": "..." }]
    }
  ]
}
```

A room is **Occupied** when it has a booking with `status: "checked-in"`, otherwise **Available**. A checked-in booking whose `checkOutTime` has passed is shown as **Overdue**.

## API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/bookings` | List bookings. Optional `?date=YYYY-MM-DD` (check-in date) and `?room=101`. |
| `POST` | `/api/bookings` | Create a check-in entry. |
| `GET` | `/api/bookings/:id` | Get one booking. |
| `PATCH` | `/api/bookings/:id` | Modify fields, or `{ "action": "check-out" }`. |
| `GET` | `/api/rooms` | Room list with availability status. |

There is intentionally **no** `DELETE` route.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without environment variables the app falls back to a **local file** (`data/bookings.json`) — great for testing, but it does **not** persist on Vercel. Set the GitHub variables below for real persistence.

## 1. Create the GitHub data repository

> Recommended: use a **separate repository** for data so that every save (commit) does not trigger a new Vercel deployment of the app.

1. Create a new GitHub repo, e.g. `rajdhani-hotel-data`.
2. Add a file `data/bookings.json` containing:

   ```json
   {
     "bookings": []
   }
   ```

3. Create a **fine-grained personal access token**:
   - GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → **Generate new token**.
   - Repository access: **Only select repositories** → choose your data repo.
   - Permissions → Repository permissions → **Contents: Read and write**.
   - Copy the token (`github_pat_...`).

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill in:

```env
GITHUB_TOKEN=github_pat_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
GITHUB_REPO=your-username/rajdhani-hotel-data
GITHUB_BRANCH=main
DATA_PATH=data/bookings.json
```

- **`GITHUB_TOKEN`** — required. Fine-grained PAT with **Contents: Read and write** on the data repository. The app also auto-detects a token stored under any other variable name when its value looks like a GitHub token (`ghp_…`, `github_pat_…`, etc.), and accepts aliases such as `GH_TOKEN`, `GITHUB_KEY`, `GH_PAT`.
- **`GITHUB_REPO`** — `owner/repo` of the data repository. On Vercel this can be omitted: the app auto-detects the repository it was deployed from (`VERCEL_GIT_REPO_OWNER` / `VERCEL_GIT_REPO_SLUG`) and stores `data/bookings.json` there. A separate data repository is still recommended so that saves do not trigger new Vercel deployments.
- **`GITHUB_BRANCH`** — branch to read/write (default `main`).
- **`DATA_PATH`** — path of the JSON file in that repository (default `data/bookings.json`).

Optional:

```env
# Comma-separated rooms shown on the dashboard (default 101–112)
ROOMS=101,102,103,104,105,106,107,108,109,110,111,112
# Dashboard title (default "Rajdhani Hotel")
NEXT_PUBLIC_HOTEL_NAME=Rajdhani Hotel
```

Any room number that appears in a booking is always displayed even if not listed in `ROOMS`.

## 3. Deploy to Vercel

1. Push this project to a GitHub repository (the app repo).
2. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import the app repo.
3. Framework preset: **Next.js** (auto-detected). Leave build settings as default.
4. Under **Environment Variables**, add `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH`, `DATA_PATH` (and optional ones).
5. Click **Deploy**.

Every check-in, edit, or check-out commits the updated `data/bookings.json` to your data repository. Nothing is ever deleted — you can inspect the full commit history in GitHub at any time.

### Troubleshooting

- **`EROFS: read-only file system, mkdir '/var/task/data'`** — the Vercel deployment has no GitHub env vars, so it fell back to local-file storage (which is read-only on Vercel). Add `GITHUB_TOKEN` and `GITHUB_REPO` in **Vercel → Project → Settings → Environment Variables** (for Production, Preview and Development), then **redeploy** (env changes only apply to new deployments).
- **`GitHub read failed (401/403)`** — the token is invalid or lacks **Contents: Read and write** on the data repository.
- **`GitHub read failed (404)`** — `GITHUB_REPO` is wrong, or the branch in `GITHUB_BRANCH` does not exist. The data file itself does not need to exist beforehand; it is created on the first save.

## Scripts

```bash
npm run dev        # start dev server
npm run build      # production build
npm run start      # run production build
npm run typecheck  # TypeScript check
```
