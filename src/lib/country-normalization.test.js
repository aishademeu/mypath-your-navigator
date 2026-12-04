import test from "node:test";
import assert from "node:assert/strict";
import { countryMatches, normalizeCountry } from "./country-normalization.js";

test("normalizes Kazakhstan and Central Asian country names to ISO alpha-2 codes", () => {
  assert.equal(normalizeCountry("Kazakhstan"), "KZ");
  assert.equal(normalizeCountry("KZ"), "KZ");
  assert.equal(normalizeCountry("Kyrgyzstan"), "KG");
  assert.equal(normalizeCountry("Uzbekistan"), "UZ");
});

test("matches country names against ISO-coded opportunity eligibility", () => {
  assert.equal(countryMatches("Kazakhstan", ["KZ"]), true);
  assert.equal(countryMatches("KZ", ["Kazakhstan"]), true);
  assert.equal(countryMatches("United States", ["US"]), true);
  assert.equal(countryMatches("Türkiye", ["TR"]), true);
});

test("does not match genuinely different countries", () => {
  assert.equal(countryMatches("Kazakhstan", ["KG", "UZ", "TJ"]), false);
  assert.equal(countryMatches("India", ["IN", "PK"]), true);
});

test("supports worldwide and unspecified eligibility", () => {
  assert.equal(countryMatches("Kazakhstan", "worldwide"), true);
  assert.equal(countryMatches("Kazakhstan", "KZ"), true);
  assert.equal(countryMatches("Kazakhstan", "United States"), false);
  assert.equal(countryMatches("Kazakhstan", ["worldwide"]), true);
  assert.equal(countryMatches("Kazakhstan", null), true);
  assert.equal(countryMatches(undefined, ["US"]), true);
});

test("normalizes whitespace, punctuation, and diacritics", () => {
  assert.equal(normalizeCountry("  Republic of Kazakhstan  "), "KZ");
  assert.equal(normalizeCountry("  Türkiye "), "TR");
  assert.equal(normalizeCountry("Some Unlisted Country"), "some unlisted country");
});
