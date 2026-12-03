// Переклад полів з адмінки (uk → en) мовною моделлю — замість безкоштовного
// Google Translate, що перекладав HTML шматками без контексту.
// Доступ лише адміністраторам: JWT з адмінки перевіряємо тим самим секретом,
// яким його підписує PostgREST (/opt/tourism/postgrest.conf, jwt-secret).

import crypto from "node:crypto";
import fs from "node:fs";

const MODEL = process.env.TRANSLATE_MODEL || "gpt-5.5";
const POSTGREST_CONF = process.env.POSTGREST_CONF || "/opt/tourism/postgrest.conf";

function readJwtSecret() {
  if (process.env.POSTGREST_JWT_SECRET) return process.env.POSTGREST_JWT_SECRET;
  try {
    const m = fs.readFileSync(POSTGREST_CONF, "utf8").match(/^\s*jwt-secret\s*=\s*"?([^"\n]+)"?/m);
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}
const JWT_SECRET = readJwtSecret();

const b64url = (buf) => buf.toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** true, якщо це чинний (HS256, не прострочений) токен адміністратора. */
export function isAdminToken(token) {
  if (!JWT_SECRET || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    if (header.alg !== "HS256") return false;
    const sig = b64url(crypto.createHmac("sha256", JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest());
    if (sig.length !== parts[2].length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(parts[2]))) return false;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (payload.role !== "authenticated") return false;
    return typeof payload.exp !== "number" || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

// Той самий словник, що й у scripts/translate-en-llm.mjs (масовий переклад).
const SYSTEM = `You translate content of the official tourism portal of Odesa Oblast, Ukraine (tourism.od.gov.ua) from Ukrainian into English.

Input: a JSON object whose values are Ukrainian texts (plain text or HTML). Output: a JSON object with EXACTLY the same keys and the English translations as values.

Rules:
- Natural, fluent, inviting English of a quality travel guide — not word-for-word. Keep every fact, number, date, phone, price and name; do not add or drop information.
- HTML: keep the markup exactly — same tags, nesting, attributes and link URLs. Translate only human-readable text. Never wrap plain text in HTML or strip HTML from HTML.
- Ukrainian place names: official Ukrainian national transliteration (KMU Resolution No. 55): Odesa, Izmail, Bilhorod-Dnistrovskyi, Chornomorsk, Kiliia, Vylkove, Reni, Bolhrad, Tatarbunary, Podilsk, Balta, Rozdilna, Berezivka, Zatoka, Serhiivka, Shabo, Tuzly etc. NEVER Russian forms (Odessa, Ismail, Belgorod-Dnestrovsky, Vilkovo).
- область → Oblast ("Odesa Oblast"); район → District; громада → Hromada; вул. → St.; просп. → Ave.; пров. → Ln.; пл. → Sq.
- Churches by dedication in English usage: Свято-Миколаївська церква → St. Nicholas Church; Свято-Покровський собор → Holy Protection (Pokrova) Cathedral; Свято-Успенський → Dormition; Свято-Преображенський → Transfiguration.
- Well-known institutions: their established English names.
- Opening hours: "Mon–Fri 9:00–18:00", "daily", "closed on Mondays".
- Repertoire / schedule lines like "01.10 – Title – 18:00": keep every line, its order, dates, times and dashes exactly; translate only the titles, using established English titles of well-known works (operas, ballets, plays, fairy tales).
- Short fields (names, titles, addresses) stay short: no extra words, no quotes, no trailing period.
- Output only the JSON object.`;

const MAX_CHARS = 60_000;

export function registerTranslateRoute(app, openai) {
  app.post("/api/assistant/translate", async (req, res) => {
    const auth = String(req.headers.authorization || "");
    if (!isAdminToken(auth.replace(/^Bearer\s+/i, ""))) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const fields = req.body?.fields;
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
      res.status(400).json({ error: "fields required" });
      return;
    }
    const src = Object.fromEntries(Object.entries(fields).filter(([, v]) => typeof v === "string" && v.trim()));
    if (!Object.keys(src).length) {
      res.json({ fields: {} });
      return;
    }
    if (JSON.stringify(src).length > MAX_CHARS) {
      res.status(413).json({ error: "too_long" });
      return;
    }
    try {
      const completion = await openai.chat.completions.create(
        {
          model: MODEL,
          reasoning_effort: "low",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: JSON.stringify(src) },
          ],
        },
        { timeout: 120_000 },
      );
      const out = JSON.parse(completion.choices[0]?.message?.content || "{}");
      const result = {};
      for (const k of Object.keys(src)) if (typeof out[k] === "string") result[k] = out[k];
      res.json({ fields: result });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[translate] error:", err?.status || "", err?.message || err);
      res.status(502).json({ error: "translate_failed" });
    }
  });
}
