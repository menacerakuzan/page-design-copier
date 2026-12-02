import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAdminToken } from "@/lib/adminAuth";
import { loadWinterSetting, sha256Hex, type WinterMode } from "@/lib/siteSettings";

/**
 * Зимова тема.
 *
 * Вмикається в адмінці (Сайт → Зимова тема). Поки режим «прихований перегляд»,
 * тему бачать лише ті, хто відкрив приховане посилання `?winter=<токен>`
 * (токен запам'ятовується в цьому браузері), і залогінені адміністратори.
 * `?winter=off` — забути токен і повернутись до звичайного сайту.
 *
 * Сама тема — src/v2/winter/* (сніг окремим lazy-чанком, гірлянда під бровою
 * головної, ялинка у футері, кнопка ❄). Вмикає її хук useZyma.
 */

const TOKEN_KEY = "odesa-winter-token";

type WinterContextValue = {
  active: boolean;
  mode: WinterMode;
  /** Налаштування вже відоме (щоб не почати вантажити звичайне відео хіро, а потім перемкнутись на зимове). */
  ready: boolean;
};

const WinterContext = createContext<WinterContextValue>({
  active: false,
  mode: "off",
  ready: true,
});

const readStorage = (key: string) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const writeStorage = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* приватний режим — просто не запам'ятаємо */ }
};

/** Забирає ?winter=… з адреси (щоб токен не розлітався далі при копіюванні посилання). */
function consumeUrlToken(): string | null {
  if (typeof window === "undefined") return readStorage(TOKEN_KEY);
  const url = new URL(window.location.href);
  const param = url.searchParams.get("winter");
  if (param === null) return readStorage(TOKEN_KEY);
  url.searchParams.delete("winter");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  if (param === "off" || param === "") {
    writeStorage(TOKEN_KEY, null);
    return null;
  }
  writeStorage(TOKEN_KEY, param);
  return param;
}

export function WinterThemeProvider({ children }: { children: ReactNode }) {
  const [token] = useState(consumeUrlToken);
  const [tokenHash, setTokenHash] = useState<string | null>(null);

  const { data: setting, isPending } = useQuery({
    queryKey: ["site-settings", "winter"],
    queryFn: loadWinterSetting,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (!token || !globalThis.crypto?.subtle) return;
    let alive = true;
    sha256Hex(token).then((h) => { if (alive) setTokenHash(h); }, () => {});
    return () => { alive = false; };
  }, [token]);

  const mode = setting?.mode ?? "off";
  const active =
    mode === "on" ||
    (mode === "preview" && (!!getAdminToken() || (!!tokenHash && tokenHash === setting?.tokenHash)));

  // Прихований перегляд: поки рахується хеш токена з посилання, тема ще «невідома»
  const ready = !isPending && (!token || !globalThis.crypto?.subtle || tokenHash !== null);

  const value = useMemo<WinterContextValue>(() => ({ active, mode, ready }), [active, mode, ready]);

  return <WinterContext.Provider value={value}>{children}</WinterContext.Provider>;
}

export const useWinterTheme = () => useContext(WinterContext);
