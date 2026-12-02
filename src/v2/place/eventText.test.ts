import { describe, expect, it } from "vitest";
import { splitEventHtml } from "./eventText";

const SUB = "Репертуар грудня 2026 року";

describe("splitEventHtml", () => {
  it("strips the template: subtitle repeat and short tickets line", () => {
    const r = splitEventHtml(
      '<p>Репертуар грудня 2026</p><p>Придбати квитки: <a href="https://t.ua/a">https://t.ua/a</a></p><p></p>',
      SUB,
    );
    expect(r).toEqual({ text: "", tickets: "https://t.ua/a" });
  });

  it("keeps a real description, headings and quotes", () => {
    const html = "<h3>Про виставу</h3><p>Казка для всієї родини.</p><blockquote>Цитата</blockquote>";
    expect(splitEventHtml(html, SUB).text).toBe(html);
  });

  it("keeps a long paragraph that mentions tickets, and still takes its link", () => {
    const p = '<p>Прем\'єра сезону: велика вистава з оркестром, хором і балетом. Квитки на <a href="https://t.ua">сайті театру</a>.</p>';
    expect(splitEventHtml(p, SUB)).toEqual({ text: p, tickets: "https://t.ua" });
  });

  it("wraps plain text without <p>", () => {
    expect(splitEventHtml("Опис без абзаців", SUB).text).toBe("<p>Опис без абзаців</p>");
  });

  it("prefers the website field for tickets", () => {
    expect(splitEventHtml('<p>Квитки: <a href="https://x.ua">x</a></p>', SUB, "https://site.ua").tickets).toBe("https://site.ua");
  });
});
