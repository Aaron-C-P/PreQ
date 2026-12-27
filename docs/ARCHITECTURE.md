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

## Roadmap

1. Pilot with one organisation, with its written permission.
2. Collect arrival counts (the CSV export). Public data has no branch-level arrivals, so this is what a demand forecast needs.
3. Compare simple forecasting baselines on those counts, with chronological validation.
4. SMS notice when the turn is near; database; staff accounts.
