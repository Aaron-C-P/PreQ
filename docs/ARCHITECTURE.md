# Pre-queue design

## Flow

```
phone / staff desk --HTTP--> server/api.ts --> server/service.ts --> server/store.ts (JSON file)
                                                   |
                                   server/queue.ts + calendar.ts (pure rules)
```

## Accounts and applications

Sign-in and applications use Firebase. A role comes from the `adminUsers` and `csoUsers` collections, which only admins can write; `firestore.rules` enforces who reads what. `src/demo/` replaces Firebase with browser storage for `npm run demo`.

The queue server does not check Firebase sign-ins: its desk uses the separate staff key.

## Queue rules

- A ticket is for today until closing time, otherwise the next open day (Jamaica time, weekends and listed holidays skipped).
- Only people who have checked in are called, lowest number first. Joining early keeps your place.
- Priority customers go first, but after two in a row a waiting regular customer is called.
- The wait is a range: low assumes absent people never show, high assumes they all do. It uses the average service time after five served visits, a configured default before that.
- Typical wait by hour appears only for hours with at least five recorded visits.

## Choices and trade-offs

- **No new dependencies.** Node's own HTTP server and test runner.
- **A separate server, not Firestore.** The rules must be enforced somewhere the customer cannot edit, and it can be tested with no cloud project.
- **A JSON file.** Simple for a one-process pilot; not safe for several servers.
- **Arrival code instead of GPS.** No location tracking. A code can be shared by phone, so staff should treat it as a deterrent.

## Limits before real use

- One shared staff key, no per-person accounts or audit log.
- Needs HTTPS in front of it before it leaves your machine.
- Join limit is 10 per hour per network address; behind a proxy or a shared mobile network this needs rethinking.
- No SMS or push notice; the customer keeps the page open or reopens it.
- Tickets are never pruned.
- Holiday list needs checking against the official one.

## Hosted on Vercel

`api/index.ts` reuses `server/handler.ts`. Instead of one long-running process, `server/shared.ts` loads the queue (from a private Blob file, or the runtime cache in `server/cache.ts` when no store is connected) for each request and writes it back only if nobody else has in between (ETag check), redoing the work otherwise.

## Forecasting

```
analytics/data.py (generate or load, validate) --> models.py (baselines, models, time-ordered tests)
    --> run.py --> docs/reports/*.md + public/forecast.json --> src/forecast/ForecastView.tsx
```

It runs offline, so the site needs no Python server. The earlier plan proposed Streamlit, Plotly and DuckDB; a page inside the existing React app and plain CSV files cover the same need with one deployment. PostgreSQL and a separate forecasting API are deferred until real, changing data exists.

See [ROADMAP.md](ROADMAP.md).
