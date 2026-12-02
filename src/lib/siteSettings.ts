import { db } from "@/lib/apiClient";

/**
 * Глобальні налаштування сайту (таблиця site_settings, міграція 20261029).
 * Поки там один ключ — зимова тема.
 */

/**
 * off     — нікому не показуємо;
 * preview — лише за прихованим посиланням (?winter=<токен>) і адміністраторам;
 * on      — усім відвідувачам.
 */
export type WinterMode = "off" | "preview" | "on";

export type WinterThemeSetting = {
  mode: WinterMode;
  /** SHA-256 (hex) токена з прихованого посилання. Сам токен у базі не зберігаємо. */
  tokenHash?: string;
};

const WINTER_KEY = "winter_theme";

const isMode = (v: unknown): v is WinterMode => v === "off" || v === "preview" || v === "on";

export async function loadWinterSetting(): Promise<WinterThemeSetting> {
  const { data, error } = await db.from("site_settings").select("value").eq("key", WINTER_KEY).maybeSingle();
  // Немає таблиці (міграцію ще не застосовано) або рядка — тема вимкнена.
  if (error || !data) return { mode: "off" };
  const value = (data as { value?: Record<string, unknown> }).value ?? {};
  return {
    mode: isMode(value.mode) ? value.mode : "off",
    tokenHash: typeof value.tokenHash === "string" ? value.tokenHash : undefined,
  };
}

export async function saveWinterSetting(setting: WinterThemeSetting): Promise<void> {
  const { error } = await db.from("site_settings").upsert(
    { key: WINTER_KEY, value: setting, updated_at: new Date().toISOString() },
    { onConflict: "key" },
  );
  if (error) throw error;
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Випадковий токен для прихованого посилання (128 біт, url-safe). */
export function makePreviewToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 24);
}

/* ───────────────────────── Відео на головній ───────────────────────── */

/**
 * Один набір відео для першого екрана головної. Обов'язкове лише `video` (для ПК);
 * без нього набір вважається порожнім і сайт показує вбудоване відео з коду.
 * Телефонні поля необов'язкові — тоді на телефоні те саме, що й на ПК.
 */
export type HeroClip = {
  video?: string;
  poster?: string;
  videoMobile?: string;
  posterMobile?: string;
};

export type HeroVideoSetting = {
  /** Звичайне відео (замість вбудованого). */
  normal: HeroClip;
  /** Зимове — поки ввімкнена зимова тема. */
  winter: HeroClip;
};

const HERO_KEY = "hero_video";
const CLIP_FIELDS = ["video", "poster", "videoMobile", "posterMobile"] as const;

/** Пропускаємо лише звичайні посилання (https://… або /шлях) — ніяких javascript:, data: тощо. */
export function cleanMediaUrl(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(s) ? s : undefined;
}

function cleanClip(v: unknown): HeroClip {
  const src = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: HeroClip = {};
  for (const f of CLIP_FIELDS) {
    const url = cleanMediaUrl(src[f]);
    if (url) out[f] = url;
  }
  return out;
}

export async function loadHeroVideoSetting(): Promise<HeroVideoSetting> {
  const { data, error } = await db.from("site_settings").select("value").eq("key", HERO_KEY).maybeSingle();
  // Немає рядка або помилка — показуємо вбудовані відео.
  if (error || !data) return { normal: {}, winter: {} };
  const value = (data as { value?: Record<string, unknown> }).value ?? {};
  return { normal: cleanClip(value.normal), winter: cleanClip(value.winter) };
}

/**
 * Посилання на власне сховище зберігаємо відносними (/storage/v1/…), як і решту
 * медіа сайту (див. scripts/relativize-media-urls.sql), — щоб не залежати від домену.
 */
export function relativizeStorageUrl(url: string, origin = globalThis.location?.origin): string {
  try {
    const u = new URL(url);
    if (origin && u.origin === origin && u.pathname.startsWith("/storage/v1/")) return u.pathname + u.search;
  } catch {
    /* вже відносне */
  }
  return url;
}

function relativizeClip(c: HeroClip): HeroClip {
  const out: HeroClip = {};
  for (const f of CLIP_FIELDS) if (c[f]) out[f] = relativizeStorageUrl(c[f]!);
  return out;
}

export async function saveHeroVideoSetting(setting: HeroVideoSetting): Promise<void> {
  const value = { normal: relativizeClip(cleanClip(setting.normal)), winter: relativizeClip(cleanClip(setting.winter)) };
  const { error } = await db.from("site_settings").upsert(
    { key: HERO_KEY, value, updated_at: new Date().toISOString() },
    { onConflict: "key" },
  );
  if (error) throw error;
}
