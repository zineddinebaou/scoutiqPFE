import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const LOCALES = ["en", "fr", "ar"];
const BASE_LOCALE = "en";
const MESSAGES_DIR = resolve(import.meta.dirname, "../messages");

function flattenKeys(node, prefix = "") {
  const keys = new Map();
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return keys;
  }

  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const nested = flattenKeys(value, path);
      for (const [nestedKey, nestedValue] of nested.entries()) {
        keys.set(nestedKey, nestedValue);
      }
    } else {
      keys.set(path, value);
    }
  }

  return keys;
}

function loadDictionary(locale) {
  const filePath = resolve(MESSAGES_DIR, `${locale}.json`);
  const raw = readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function main() {
  const dictionaries = new Map();
  for (const locale of LOCALES) {
    dictionaries.set(locale, flattenKeys(loadDictionary(locale)));
  }

  const baseKeys = dictionaries.get(BASE_LOCALE);
  let hasErrors = false;

  for (const locale of LOCALES) {
    const currentKeys = dictionaries.get(locale);
    const missing = [];
    const extra = [];
    const empty = [];

    for (const key of baseKeys.keys()) {
      if (!currentKeys.has(key)) {
        missing.push(key);
      }
    }

    for (const [key, value] of currentKeys.entries()) {
      if (!baseKeys.has(key)) {
        extra.push(key);
      }
      if (typeof value !== "string" || value.trim().length === 0) {
        empty.push(key);
      }
    }

    if (missing.length > 0 || extra.length > 0 || empty.length > 0) {
      hasErrors = true;
      console.error(`\n[i18n-audit] Issues found in messages/${locale}.json:`);
      if (missing.length > 0) {
        console.error(`  Missing (${missing.length}):`);
        for (const k of missing) console.error(`    - ${k}`);
      }
      if (extra.length > 0) {
        console.error(`  Extra (${extra.length}):`);
        for (const k of extra) console.error(`    + ${k}`);
      }
      if (empty.length > 0) {
        console.error(`  Empty / non-string (${empty.length}):`);
        for (const k of empty) console.error(`    ! ${k}`);
      }
    } else {
      console.log(
        `[i18n-audit] messages/${locale}.json OK (${currentKeys.size} keys matched)`
      );
    }
  }

  if (hasErrors) {
    console.error("\n[i18n-audit] FAILED: Translation dictionaries are out of sync.");
    process.exit(1);
  }

  console.log("\n[i18n-audit] PASSED: All translation keys are in 100% parity.");
}

main();
