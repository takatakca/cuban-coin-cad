# Backup & Recovery — Canada Coin Token

## Backups

| What | Frequency | Where |
| --- | --- | --- |
| Postgres database (full) | Daily, automatic | Lovable Cloud (Supabase) |
| Compliance CSV exports | On demand via `/admin → Reports` | Admin operator's machine + secure storage |
| `admin_audit_logs` snapshot | Weekly export | Long-term cold storage |
| `incident_reports` snapshot | Weekly export | Long-term cold storage |

### Database export

1. From `/admin → Reports`, export the following report types weekly and
   store in a secure off-site location:
   - `admin_audit_logs`
   - `kyc_cases`
   - `compliance_flags`
   - `fraud_events`
   - `settlements`
   - `deposits`
   - `refunds`
   - `disputes`
2. Every export is logged in `report_exports` (admin RPC `log_report_export`).
3. Verify file integrity (hash) and store in encrypted storage.

### Report export schedule (compliance)

- **Daily**: deposits, settlements, fraud events.
- **Weekly**: KYC cases, compliance flags, admin audit logs.
- **Monthly**: full database snapshot.

## Recovery

### Lost row(s) (operational mistake)

1. Identify the time window from `admin_audit_logs`.
2. Request a point-in-time restore of the affected table from Lovable
   Cloud.
3. Reconcile against `admin_audit_logs` and any external bank records.

### Total database loss

1. Restore most recent daily snapshot.
2. Replay `payment_webhook_events` rows that arrived after the snapshot
   timestamp via `ingest_payment_webhook`.
3. Manually re-confirm any deposits that landed in the gap, cross-checking
   the bank reference number.
4. Notify affected users via in-app notification + email (Twilio for
   phone).

### Compromised admin account

1. In Supabase Auth, force sign-out for the admin user.
2. Remove their row from `user_roles`.
3. Review `admin_audit_logs.admin_user_id = <id>` for the last 30 days.
4. Open a `critical` incident report and follow the incident process.

## Incident recovery checklist

For every incident:

- [ ] Open `incident_reports` row at correct severity.
- [ ] Snapshot affected tables (export CSVs).
- [ ] Notify affected users.
- [ ] Apply fix (migration / config / RPC).
- [ ] Verify with end-to-end test.
- [ ] Update `incident_reports` with `resolution_notes`, transition status
      to `resolved`.
- [ ] Post-mortem appended to `docs/` if severity ≥ high.
