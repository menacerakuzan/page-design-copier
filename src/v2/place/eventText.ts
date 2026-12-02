/**
 * Розбір опису події: див. useEventParts (parts.tsx). Окремо від React, щоб
 * тестувати без рендеру.
 */

// \b у JS не бачить меж кириллічних слів, тому межі — через пробіли/краї рядка.
const norm = (x: string) =>
  ` ${x.toLowerCase().replace(/[^a-zа-яіїєґ0-9]+/gi, " ")} `
    .replace(/ (року|рік|на)(?= )/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Скільки тексту, окрім самого посилання, ще може бути в рядку «Придбати квитки: …». */
const TICKET_LABEL_MAX = 40;

export function splitEventHtml(html: string, subtitle: string, website = ""): { text: string; tickets: string } {
  let tickets = website;
  if (!html.trim() || typeof DOMParser === "undefined") return { text: "", tickets };
  const root = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild!;
  const sub = norm(subtitle);
  const keep: string[] = [];
  root.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent || "").trim();
      if (t && norm(t) !== sub) keep.push(`<p>${node.textContent!.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`);
      return;
    }
    if (!(node instanceof Element)) return;
    const text = (node.textContent || "").trim();
    // Порожні абзаци, але не картинки/відео без тексту
    if (!text && !node.querySelector("img, iframe, video")) return;
    const a = node.querySelector("a[href]");
    if (a && /квитк|ticket/i.test(text)) {
      const label = text.replace(a.textContent || "", "").trim();
      if (label.length <= TICKET_LABEL_MAX) {
        tickets ||= a.getAttribute("href") || "";
        return;
      }
      // Довгий абзац про квитки — це текст; посилання з нього теж беремо для кнопки
      tickets ||= a.getAttribute("href") || "";
    }
    if (sub && text && norm(text) === sub) return;
    keep.push(node.outerHTML);
  });
  return { text: keep.join(""), tickets };
}
