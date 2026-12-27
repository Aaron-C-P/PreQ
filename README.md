# PreQue

A pre-queue for banks and service offices in Jamaica: take a number from your phone, arrive near your turn, and check in with a code shown inside the branch.

The branches in `server/config/branches.json` are **made-up samples**.

## What works

| Who | Can do | Page |
|---|---|---|
| Customer | See the line, join (also before opening), check in, track position, cancel | `/queue` |
| Staff | Show the check-in code, call next, mark served or no-show, add walk-ins, download arrival counts | `/queue/staff` |

No name, phone number or account details are collected for the pre-queue.

The older sign-up, application, admin and officer screens (Firebase) are still in the app and are **not** connected to this queue.

## Run it

Needs Node 24 or later.

```powershell
npm ci
```

```powershell
$env:STAFF_KEY = "choose-a-long-key"; npm start
```

Open http://127.0.0.1:8787/queue. For development, run `npm run server` and `npm run dev` in two terminals.

| Variable | Default | Meaning |
|---|---|---|
| `STAFF_KEY` | random, printed at start | Key for the staff desk |
| `PORT` | 8787 | Server port |
| `HOST` | 127.0.0.1 | Set to `0.0.0.0` to allow other devices |
| `DATA_FILE` | `server/data/queue.json` | Where tickets are kept |

## Test it

```powershell
npm test
```

```powershell
npm run typecheck:server
```

`npm run build` fails on type errors in the older screens that predate the pre-queue; `npm start` uses `vite build`, which skips type checking.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the rules, design choices, limits and roadmap.

## Staff accounts for the older screens

No passwords are kept in the code. The setup scripts read `ADMIN_PASSWORD` or `CSO_PASSWORD` from the environment. Admin sign-in only admits accounts that have a document in the `adminUsers` collection; with the included Firestore rules, create the first one in the Firebase console. Users added by an admin receive an email link to set their password.
