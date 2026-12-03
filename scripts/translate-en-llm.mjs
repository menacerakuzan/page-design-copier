#!/usr/bin/env node
/**
 * Переклад контенту сайту українська → англійська через OpenAI (замість
 * безкоштовного Google Translate, що перекладав HTML шматками без контексту).
 *
 * Перекладає ВСІ поля з українським текстом і ПЕРЕЗАПИСУЄ відповідні *_en.
 * Порожні українські поля пропускає (англійське не чіпає).
 *
 * Використання:
 *   node scripts/translate-en-llm.mjs --sample 5            # спроба на 5 об'єктах, без запису
 *   node scripts/translate-en-llm.mjs --backup              # зберегти поточні *_en у JSON
 *   node scripts/translate-en-llm.mjs --apply [--only tourism_objects]
 *   node scripts/translate-en-llm.mjs --apply --new-fields   # лише поля з міграції 20261203
 *
 * Env: OPENAI_API_KEY (береться з .env.local основного проєкту, якщо не задано),
 *      TRANSLATE_MODEL (default gpt-5.5), DATABASE_URL.
 */

import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const BACKUP = args.includes("--backup");
const SAMPLE = args.includes("--sample") ? Number(args[args.indexOf("--sample") + 1] || 5) : 0;
const ONLY = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const CONCURRENCY = 4;

function loadEnvFile(file) {
  try {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  } catch { /* немає файлу */ }
}
loadEnvFile(path.resolve(".env.local"));
loadEnvFile("/opt/tourism/page-design-copier/.env.local");

const MODEL = process.env.TRANSLATE_MODEL || "gpt-5.5";
const KEY = process.env.OPENAI_API_KEY;
if (!KEY) throw new Error("OPENAI_API_KEY не задано");
const DB = process.env.DATABASE_URL;
if (!DB) throw new Error("DATABASE_URL не задано (див. .env.local)");

const NEW_FIELDS = args.includes("--new-fields");

/** Таблиця → поля (українське → англійське = поле + "_en"). */
const ALL_TABLES = {
  tourism_objects: ["name", "subtitle", "description", "detailed_info", "address", "hours", "amenities"],
  cities: ["name", "subtitle", "description"],
  districts: ["name", "subtitle", "description"],
  routes: ["name", "description", "content"],
  content_cards: ["title", "subtitle"],
};

/** Поля з міграції 20261203 — для --new-fields (решту вже перекладено). */
const MIGRATION_20261203 = {
  tourism_objects: ["repertoire"],
  cities: ["detailed_info"],
  districts: ["detailed_info"],
};

const TABLES = NEW_FIELDS ? MIGRATION_20261203 : ALL_TABLES;

const SYSTEM = `You translate content of the official tourism portal of Odesa Oblast, Ukraine (tourism.od.gov.ua) from Ukrainian into English.

Input: a JSON object whose values are Ukrainian texts (plain text or HTML). Output: a JSON object with EXACTLY the same keys and the English translations as values.

Rules:
- Natural, fluent, inviting English of a quality travel guide — not word-for-word. Keep every fact, number, date, phone, price and name; do not add or drop information.
- HTML: keep the markup exactly — same tags, nesting, attributes and link URLs. Translate only human-readable text (including link text and alt/title attributes when they are words, not URLs). Never wrap plain text in HTML or strip HTML from HTML.
- Ukrainian place names: official Ukrainian national transliteration (KMU Resolution No. 55): Odesa, Izmail, Bilhorod-Dnistrovskyi, Chornomorsk, Kiliia, Vylkove, Reni, Bolhrad, Tatarbunary, Podilsk, Balta, Rozdilna, Berezivka, Zatoka, Serhiivka, Shabo, Tuzly, Lyman etc. NEVER Russian forms (Odessa, Ismail, Belgorod-Dnestrovsky, Kiliya, Vilkovo).
- область → Oblast ("Odesa Oblast"); район → District ("Izmail District"); громада → Hromada; вул. → St.; просп. → Ave.; пров. → Ln.; пл. → Sq.; м. (місто) → omit or "city of".
- Churches and religious sites by dedication in English usage: Свято-Миколаївська церква → St. Nicholas Church; Свято-Покровський собор → Holy Protection (Pokrova) Cathedral; Свято-Успенський → Dormition; Свято-Преображенський → Transfiguration.
- Well-known institutions: use their established English names (e.g. Odesa National Academic Opera and Ballet Theatre, Odesa Philharmonic).
- Opening hours: "Mon–Fri 9:00–18:00", "daily", "closed on Mondays".
- Repertoire / schedule lines like "01.10 – Title – 18:00": keep every line, its order, dates, times and dashes exactly; translate only the titles, using established English titles of well-known works (operas, ballets, plays, fairy tales).
- Short fields (names, titles, addresses) stay short: no extra words, no quotes, no trailing period.
- Output only the JSON object.`;

async function translateBatch(fields, attempt = 1) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: JSON.stringify(fields) },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    if (attempt < 4 && (res.status === 429 || res.status >= 500)) {
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      return translateBatch(fields, attempt + 1);
    }
    throw new Error(`OpenAI ${res.status}: ${body.slice(0, 300)}`);
  }
  const json = await res.json();
  const out = JSON.parse(json.choices[0].message.content);
  for (const k of Object.keys(fields)) {
    if (typeof out[k] !== "string" || !out[k].trim()) {
      if (attempt < 3) return translateBatch(fields, attempt + 1);
      throw new Error(`немає перекладу для поля ${k}`);
    }
    // HTML має зберегти ті самі теги — інакше ще одна спроба
    const tags = (s) => (s.match(/<\/?[a-z][a-z0-9]*/gi) || []).length;
    if (tags(fields[k]) !== tags(out[k]) && attempt < 3) return translateBatch(fields, attempt + 1);
  }
  return { out, usage: json.usage };
}

async function pool(items, worker) {
  let i = 0;
  const run = async () => {
    while (i < items.length) {
      const idx = i++;
      await worker(items[idx], idx);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, run));
}

const client = new pg.Client({ connectionString: DB });
await client.connect();
// authenticator — NOINHERIT-член authenticated; без SET ROLE оновлення тихо зачепить 0 рядків (RLS).
await client.query("SET ROLE authenticated");

if (BACKUP) {
  const dump = {};
  for (const [table, fields] of Object.entries(TABLES)) {
    const cols = fields.map((f) => `${f}_en`).join(", ");
    dump[table] = (await client.query(`select id, ${cols} from public.${table}`)).rows;
  }
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 13);
  const file = `/opt/tourism/db-backup/en-before-llm-${stamp}.json`;
  fs.writeFileSync(file, JSON.stringify(dump, null, 1));
  console.log(`Збережено поточні *_en → ${file}`);
  await client.end();
  process.exit(0);
}

let tokensIn = 0;
let tokensOut = 0;
const failed = [];

for (const [table, fields] of Object.entries(TABLES)) {
  if (ONLY && table !== ONLY) continue;
  if (SAMPLE && table !== "tourism_objects") continue;
  const cols = fields.join(", ");
  const nonEmpty = fields.map((f) => `coalesce(${f},'')<>''`).join(" or ");
  const order = SAMPLE ? "order by length(coalesce(detailed_info,'')) desc" : "order by id";
  const limit = SAMPLE ? `limit ${SAMPLE}` : "";
  const { rows } = await client.query(`select id, ${cols} from public.${table} where ${nonEmpty} ${order} ${limit}`);
  console.log(`\n=== ${table}: ${rows.length} рядків ===`);
  let done = 0;

  await pool(rows, async (row) => {
    const src = {};
    for (const f of fields) if (row[f] && String(row[f]).trim()) src[f] = row[f];
    try {
      const { out, usage } = await translateBatch(src);
      tokensIn += usage?.prompt_tokens ?? 0;
      tokensOut += usage?.completion_tokens ?? 0;
      if (SAMPLE) {
        console.log(`\n--- ${row.id}`);
        for (const f of Object.keys(src)) console.log(`[${f}] ${String(src[f]).slice(0, 300)}\n  → ${out[f].slice(0, 300)}`);
      }
      if (APPLY) {
        const keys = Object.keys(src);
        const sets = keys.map((f, i) => `${f}_en = $${i + 1}`).join(", ");
        await client.query(`update public.${table} set ${sets} where id = $${keys.length + 1}`, [...keys.map((f) => out[f]), row.id]);
      }
    } catch (e) {
      failed.push({ table, id: row.id, error: e.message });
      console.error(`✗ ${table}/${row.id}: ${e.message}`);
    }
    done++;
    if (!SAMPLE && done % 20 === 0) console.log(`  ${done}/${rows.length}  (токени: ${tokensIn} in / ${tokensOut} out)`);
  });
}

await client.end();
console.log(`\nТокени: ${tokensIn} вхід, ${tokensOut} вихід. Модель ${MODEL}. ${APPLY ? "ЗАПИСАНО" : "без запису"}`);
if (failed.length) {
  fs.writeFileSync("scripts/translate-en-llm.failed.json", JSON.stringify(failed, null, 2));
  console.log(`Не вдалося: ${failed.length} → scripts/translate-en-llm.failed.json`);
}
