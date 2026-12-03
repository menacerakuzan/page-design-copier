import { getAdminToken } from "@/lib/adminAuth";

/**
 * Переклад з адмінки (uk → en). Основний шлях — мовна модель на нашому сервері
 * (/api/assistant/translate, лише для адміністратора): перекладає весь текст
 * разом із контекстом, зберігає HTML і пише назви за офіційною транслітерацією.
 * Якщо сервер недоступний — запасний варіант, безкоштовний Google Translate.
 */
async function translateViaServer(fields: Record<string, string>): Promise<Record<string, string> | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const res = await fetch("/api/assistant/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, string> };
    return json.fields ?? null;
  } catch {
    return null;
  }
}

async function googleTranslateText(text: string, from = "uk", to = "en"): Promise<string> {
  if (!text?.trim()) return "";
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Translate request failed");
  const data = await res.json() as Array<Array<Array<string>>>;
  return data[0].map((chunk) => chunk[0]).join("");
}

// Перекладає HTML зберігаючи теги — витягує текстові вузли, перекладає, вставляє назад
async function googleTranslateHtml(html: string, from = "uk", to = "en"): Promise<string> {
  if (!html?.trim()) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  const textNodes: Text[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      textNodes.push(node as Text);
    } else {
      node.childNodes.forEach(walk);
    }
  };
  walk(doc.body);

  await Promise.all(textNodes.map(async (node) => {
    const translated = await googleTranslateText(node.textContent!, from, to);
    node.textContent = translated;
  }));

  return doc.body.innerHTML;
}

async function googleTranslateFields<T extends Record<string, string>>(
  fields: T,
  from = "uk",
  to = "en",
): Promise<T> {
  const entries = Object.entries(fields).filter(([, v]) => v.trim());
  const results = await Promise.all(
    entries.map(async ([key, value]) => [key, await googleTranslateText(value, from, to)] as const),
  );
  return Object.fromEntries(results) as T;
}

export async function translateText(text: string, from = "uk", to = "en"): Promise<string> {
  if (!text?.trim()) return "";
  const r = from === "uk" && to === "en" ? await translateViaServer({ text }) : null;
  return r?.text ?? googleTranslateText(text, from, to);
}

export async function translateHtml(html: string, from = "uk", to = "en"): Promise<string> {
  if (!html?.trim()) return "";
  const r = from === "uk" && to === "en" ? await translateViaServer({ html }) : null;
  return r?.html ?? googleTranslateHtml(html, from, to);
}

export async function translateFields<T extends Record<string, string>>(fields: T, from = "uk", to = "en"): Promise<T> {
  const src = Object.fromEntries(Object.entries(fields).filter(([, v]) => v?.trim())) as Record<string, string>;
  if (!Object.keys(src).length) return {} as T;
  const r = from === "uk" && to === "en" ? await translateViaServer(src) : null;
  if (r && Object.keys(src).every((k) => typeof r[k] === "string")) return r as T;
  return googleTranslateFields(fields, from, to);
}
