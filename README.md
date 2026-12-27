# PreQue

A pre-queue for banks and service offices in Jamaica, plus a small application portal: take a number from your phone, arrive near your turn, check in with a code shown inside the branch, and track applications online.

The branches in `server/config/branches.json` are **made-up samples**.

**Live demo:** https://preq.vercel.app (sample branches, synthetic forecast data).

## Try it now (demo, no Firebase needed)

Needs Node 24 or later.

```powershell
npm ci
```

```powershell
$env:STAFF_KEY = "choose-a-long-key"; npm run demo
```

Open http://127.0.0.1:8787.

| Demo account | Sees |
|---|---|
| `customer@demo.test` | Applications, notifications, profile, settings |
| `officer@demo.test` | Queue desk and application review |
| `admin@demo.test` | Everything, including users and reports |

The demo password is `demo1234`. The queue desk also asks for the `STAFF_KEY`.

Demo mode keeps accounts and applications in your browser and enforces **no security**. Never enter real information.

## Run with Firebase

```powershell
$env:STAFF_KEY = "choose-a-long-key"; npm start
```

Before that, in your Firebase project:

1. Turn on Email/Password sign-in.
2. Deploy the rules: `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`
3. Create the first admin: add a user under Authentication, then a Firestore document `adminUsers/<that user's UID>`. Add officers and other users from the admin Users page.

| Variable | Default | Meaning |
|---|---|---|
| `STAFF_KEY` | random, printed at start | Key for the queue desk |
| `PORT` | 8787 | Server port |
| `HOST` | 127.0.0.1 | Set to `0.0.0.0` to allow other devices |
| `DATA_FILE` | `server/data/queue.json` | Where queue tickets are kept |

For development, run `npm run server` and `npm run dev` in two terminals (`npm run dev -- --mode demo` for demo mode).

## Look and assistant

Light and dark themes (follows the device, with a toggle), a bottom tab bar on phones, and a visit assistant at `/assistant` that turns "deposit a cheque in Half Way Tree" into a branch, service and wait.

The assistant uses a language model through Vercel AI Gateway **only if it is enabled on the account** (Vercel asks for a payment card to unlock its free credit), or if `AI_GATEWAY_API_KEY` is set. Otherwise it uses built-in keyword matching and says so under each answer. Either way, waits and dates come from the queue and forecast, not from a model.

## Demand forecast

The `/forecast` page shows expected daily customers for the next 14 open days, a tellers-needed calculator, history, model accuracy and data quality. **It runs on synthetic data** and is not evidence about any real branch.

The Python pipeline in `analytics/` produces it (Python 3.12 or later):

```powershell
pip install -r analytics/requirements.txt
```

```powershell
python analytics/run.py
```

```powershell
python -m unittest discover -s analytics/tests
```

Reports: [dataset inventory](docs/reports/dataset-inventory.md), [exploratory analysis](docs/reports/eda.md), [modelling](docs/reports/modelling.md). [Roadmap](docs/ROADMAP.md).

## Hosting on Vercel

`vercel.json` builds the demo front end and serves the queue from `api/index.ts`, storing tickets in a private Vercel Blob store if one is connected to the project. Without one it uses Vercel's runtime cache, which costs nothing but can lose tickets. Unless a `STAFF_KEY` environment variable is set, the staff key is the public `demo1234`, so treat the hosted site as a demonstration only. Screens refresh every 15 seconds to keep storage use low.

## Check it

```powershell
npm test
```

```powershell
npm run build
```

```powershell
npm run lint
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the queue rules, limits and roadmap.
