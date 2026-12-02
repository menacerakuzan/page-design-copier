import { useSyncExternalStore } from "react";

/**
 * Чи падає сніг — вибір відвідувача (кнопка ❄ у шапці й на хіро головної).
 * Запам'ятовуємо в цьому браузері: хто вимкнув — наступного разу снігу не буде.
 * Це ж і «пауза» для рухомого контенту довше 5 с (WCAG 2.2.2).
 */
const KEY = "v2-snow-off";
const listeners = new Set<() => void>();

const read = () => {
  try {
    return localStorage.getItem(KEY) !== "1";
  } catch {
    return true;
  }
};

let on = read();

export function setSnowOn(v: boolean) {
  on = v;
  try {
    if (v) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
  } catch {
    /* приватний режим — просто не запам'ятаємо */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useSnowOn() {
  return useSyncExternalStore(subscribe, () => on, () => true);
}
