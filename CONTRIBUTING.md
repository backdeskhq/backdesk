# Contributing

Backdesk is source-available, not open source: read [LICENSE.md](LICENSE.md) first.

## Report a bug

Open an [issue](https://github.com/backdeskhq/backdesk/issues/new/choose) with the version of
`backdesk`, of Node, the ORM and the database, and the smallest configuration that shows the problem.
A vulnerability goes through [SECURITY.md](SECURITY.md), never through a public issue.

## Propose a change

Open an issue before writing code, so that the change is discussed first. A pull request that was
not discussed may be closed.

## Work on the code

```sh
npm install
npm run build:ui                         # the package serves the compiled UI
npm test                                 # server tests
node examples/sqlite/server.js           # the demo, http://localhost:3050/admin
npm run dev --workspace packages/ui      # UI with hot reload, see packages/ui/DEV.md
```

The technical contract is [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The tests of the Pro features
need the private key of the licenses, which is not in this repository: they are skipped without it.
