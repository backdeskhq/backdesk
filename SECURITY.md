# Security

Backdesk is an admin panel mounted in your own application, in front of your own database: a
vulnerability in it matters. Please report one privately, not in a public issue.

## Report a vulnerability

Use the private form of this repository:
[Report a vulnerability](https://github.com/backdeskhq/backdesk/security/advisories/new).
Only the maintainers see the report.

Useful in a report: the version of `backdesk`, the ORM and the database, the options passed to
`backdesk({ ... })` that matter (never the secrets), and the steps to reproduce.

## Supported versions

Fixes are released on the latest version published on npm. Update with `npm install backdesk@latest`.
