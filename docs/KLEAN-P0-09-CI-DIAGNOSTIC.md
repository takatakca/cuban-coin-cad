# P0-09 — Build verified, pilot on hold

## 25 December 2026 · Codex

The failed jobs below ran successfully on retry. GitHub Actions completed both frozen-lockfile builds. The database checks used disposable PostgreSQL 16. The gated Cloudflare pilot was skipped. The prior zero-step failure has no confirmed cause.

| Revision | Build | Additional checks |
| --- | --- | --- |
| PR #18 `72ac348b90783e270b9bde596a4a5f2a3685ad9d` | [CI](https://github.com/takatakca/cuban-coin-cad/actions/runs/51392713175) | [Build and PostgreSQL role checks](https://github.com/takatakca/cuban-coin-cad/actions/runs/51392713135) |
| main `030d7e750ca3969dab90c66c5dbc9a22697a5584` | [CI](https://github.com/takatakca/cuban-coin-cad/actions/runs/51362676004) | [Build and PostgreSQL role checks](https://github.com/takatakca/cuban-coin-cad/actions/runs/51362676245) |

These receipts apply to the revisions listed. Recheck CI on the documentation commit. No live rollout, production migration or money movement occurred. O-19, access, restore and regulatory decisions remain open.

## Initial observation (23 December)


AVANT: Matt global approval, VPS2 freeze.

PENDANT: main CI YAML blob 02798a1734b0cc79e5af5df2d908962d6ef7edb8 matched local git hash-object. Python PyYAML BaseLoader parsed it; trigger, read permission and build command assertions 3/3 PASS. Run 51362676004 job 158686807498 failure, steps null. Bun executable absent locally; build not executed. Root cause not established; do not weaken CI or infer runner budget.

APRÈS: obtain runner logs and execute frozen-lockfile build in isolated environment before certification. No merge or deployment. Signed KLEAN (textual).
