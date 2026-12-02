import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useWinterTheme } from "@/lib/winterTheme";

const DEV_KEY = "v2-zyma";

const readDev = () => {
  if (!import.meta.env.DEV) return false;
  try {
    return sessionStorage.getItem(DEV_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * Чи показувати зимову тему (сніг, кнопку ❄, гірлянду під бровою, ялинку у футері).
 *
 * Вмикається в адмінці: Сайт → Зимова тема («Вимкнено» / «Прихований перегляд» /
 * «Для всіх», див. src/lib/winterTheme.tsx). Прихований перегляд — за посиланням
 * `?winter=<токен>` з адмінки або для залогіненого адміністратора.
 *
 * Лише в локальній розробці (npm run dev) — ще й `?zyma` / `?zyma=0` у цій вкладці,
 * щоб дивитись тему без бази. На робочому сайті цей параметр нічого не робить.
 */
export function useZyma() {
  const { active } = useWinterTheme();
  const { search } = useLocation();
  const [dev, setDev] = useState(readDev);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const p = new URLSearchParams(search).get("zyma");
    if (p === null) return;
    const v = p !== "0";
    try {
      if (v) sessionStorage.setItem(DEV_KEY, "1");
      else sessionStorage.removeItem(DEV_KEY);
    } catch {
      /* приватний режим — просто не запам'ятаємо */
    }
    setDev(v);
  }, [search]);
  return active || dev;
}
