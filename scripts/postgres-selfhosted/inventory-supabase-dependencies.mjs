#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("../../", import.meta.url).pathname;
const sourceRoot = join(root, "src");
const migrationsRoot = join(root, "supabase", "migrations");

function walk(dir, extensions) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) out.push(...walk(path, extensions));
    else if (extensions.some((ext) => name.endsWith(ext))) out.push(path);
  }
  return out;
}

const sourceFiles = walk(sourceRoot, [".ts", ".tsx", ".js", ".jsx"]);
const migrationFiles = walk(migrationsRoot, [".sql"]);
const rel = (path) => relative(root, path).replaceAll("\\", "/");

const clientFiles = new Set();
const adminFiles = new Set();
const realtimeFiles = new Set();
const storageFiles = new Set();
const rpcNames = new Set();
const tableNames = new Set();
const authMethods = new Set();

for (const path of sourceFiles) {
  const text = readFileSync(path, "utf8");
  if (/integrations\/supabase\/(client|client\.server)/.test(text)) clientFiles.add(rel(path));
  if (/\bsupabaseAdmin\b/.test(text)) adminFiles.add(rel(path));
  if (/\.channel\s*\(/.test(text)) realtimeFiles.add(rel(path));
  if (/\.storage\.from\s*\(/.test(text)) storageFiles.add(rel(path));

  for (const match of text.matchAll(/\.rpc\s*\(\s*["'`]([^"'`]+)["'`]/g)) rpcNames.add(match[1]);
  for (const match of text.matchAll(/\.from\s*\(\s*["'`]([^"'`]+)["'`]/g)) tableNames.add(match[1]);
  for (const match of text.matchAll(/\.auth\.([A-Za-z0-9_]+)/g)) authMethods.add(match[1]);
}

const sql = migrationFiles.map((p) => readFileSync(p, "utf8")).join("\n");
const sqlFunctions = new Set();
const sqlRelations = new Set();
for (const match of sql.matchAll(
  /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+(?:public\.)?([A-Za-z0-9_]+)/gi,
))
  sqlFunctions.add(match[1]);
for (const match of sql.matchAll(
  /CREATE\s+(?:TABLE|VIEW|MATERIALIZED\s+VIEW)\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([A-Za-z0-9_]+)/gi,
))
  sqlRelations.add(match[1]);

const missingRpcs = [...rpcNames].filter((name) => !sqlFunctions.has(name)).sort();
const missingRelations = [...tableNames].filter((name) => !sqlRelations.has(name)).sort();

function section(label, values) {
  console.log(`${label} (${values.length}): ${values.length ? values.join(", ") : "none"}`);
}

console.log("CCT B-01/B-02 dependency inventory");
console.log(`source files: ${sourceFiles.length}`);
console.log(`Supabase client/server import files: ${clientFiles.size}`);
console.log(`service/admin client files: ${adminFiles.size}`);
section("RPC names", [...rpcNames].sort());
section("relation names", [...tableNames].sort());
section("auth methods", [...authMethods].sort());
section("realtime files", [...realtimeFiles].sort());
section("storage files", [...storageFiles].sort());
section("RPCs not defined in committed migrations", missingRpcs);
section("relations not defined in committed migrations", missingRelations);

if (missingRpcs.length) {
  console.error(
    "Inventory warning: application RPC names are not defined in committed migrations.",
  );
}
if (storageFiles.size) {
  console.error(
    "Inventory notice: Supabase Storage usage exists and requires an explicit B-01 migration mapping.",
  );
}
