// Page d'attente canadatoken.ca : ne doit jamais réintroduire d'offre d'achat,
// de prix, de rendement ni de ressource externe. — Taktak, 2026-12-06
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../deploy/holding-page/index.html", import.meta.url), "utf8");
const visible = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<style[\s\S]*?<\/style>/g, "");

test("aucune offre financière ni chiffre de marché", () => {
  for (const bad of [
    /buy now/i,
    /\bAPY\b/i,
    /market cap/i,
    /capitalisation/i,
    /staking/i,
    /\$\s?\d/,
    /\d\s?\$/,
    /fairtrade/i,
    /tarif/i,
  ]) {
    assert.doesNotMatch(visible, bad, `motif interdit : ${bad}`);
  }
});

test("dit explicitement qu'aucune vente n'est offerte (FR et EN)", () => {
  assert.match(visible, /Aucune vente/);
  assert.match(visible, /No sale/);
});

test("autonome : aucun script ni ressource externe", () => {
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /<link[^>]+href=/i);
  assert.doesNotMatch(html, /src=/i);
});
