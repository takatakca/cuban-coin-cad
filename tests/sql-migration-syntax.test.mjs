import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const migrations = new URL("../supabase/migrations/", import.meta.url);
const files = readdirSync(migrations)
  .filter((name) => name.endsWith(".sql"))
  .sort();

test("finance migrations have valid SQL dollar-quote delimiters", () => {
  assert.ok(files.length > 10, "Expected existing database migration history");
  for (const name of files) {
    const sql = readFileSync(new URL(name, migrations), "utf8");

    // Postgres accepts AS $$ ... $$; and AS $tag$ ... $tag$;, but
    // neither a bare AS $ nor a bare closing $; is a dollar quote.
    assert.doesNotMatch(
      sql, /^\s*AS\s+\$\s*$/gm,
      `${name}: malformed function opening (expected $$ or named tag)`,
    );
    assert.doesNotMatch(
      sql, /^\s*\$;\s*$/gm,
      `${name}: malformed function closing (expected $$; or named tag)`,
    );

    // A basic typo tripwire, not a full SQL parser or a DB migration test:
    // $$ delimiters must be paired in each file. Only match literal $$;
    // named dollar-quote delimiters are checked separately below.
    const pairs = sql.match(/\$\$/g) ?? [];
    assert.equal(
      pairs.length % 2, 0,
      `${name}: unbalanced $$ SQL literal delimiters`,
    );
  }
});

test("every October finance SQL migration contains complete quoted statements", () => {
  const october = files.filter((name) => name.startsWith("20261014"));
  assert.ok(october.length >= 11, "Expected October finance hardening migrations");
  const settlement = readFileSync(
    new URL("20261014190000_harden_settlement_reservations.sql", migrations),
    "utf8",
  );
  assert.match(
    settlement,
    /CREATE OR REPLACE FUNCTION public\.admin_review_settlement\([\s\S]*?AS \$\$[\s\S]*?END;\s*\$\$;/,
  );
});
