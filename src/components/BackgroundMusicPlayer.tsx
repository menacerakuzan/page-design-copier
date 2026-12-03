import { useEffect, useRef, useState } from "react";

const TRACK_URL = "/audio/shchedryk.m4a"; // «Щедрик» (М. Леонтович), із затуханням наприкінці — грає по колу
const DEFAULT_VOLUME = 35; // 0–100, комфортний рівень для фонової музики
const FADE_MS = 1400;
const STORAGE_VOLUME = "bg-music-volume";

/**
 * Логіка фонової музики сайту — для власних кнопок (див. v2/lib/music).
 * Звичайний <audio> з власного файлу (раніше — прихований YouTube-плеєр).
 * Файл не вантажиться, доки відвідувач не ввімкне музику (preload="none"),
 * а вмикається лише прямим кліком — так вимагають autoplay-політики браузерів.
 * Вимкнення — плавне затихання й пауза, щоб не тягнути трафік вхолосту.
 */
export function useBackgroundMusic() {
  // Лишається для сумісності з MusicProvider (раніше туди монтувався YouTube-iframe).
  const hostRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRaf = useRef<number | null>(null);
  const [unmuted, setUnmuted] = useState(false);
  const [volume, setVolume] = useState(() => {
    try {
      const saved = Number(sessionStorage.getItem(STORAGE_VOLUME));
      return saved > 0 && saved <= 100 ? saved : DEFAULT_VOLUME;
    } catch {
      return DEFAULT_VOLUME;
    }
  });

  useEffect(() => {
    const audio = new Audio();
    audio.src = TRACK_URL;
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0;
    audioRef.current = audio;
    return () => {
      if (fadeRaf.current) cancelAnimationFrame(fadeRaf.current);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, []);

  const fadeTo = (target: number, onDone?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeRaf.current) cancelAnimationFrame(fadeRaf.current);
    const start = audio.volume;
    const end = target / 100;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / FADE_MS);
      const eased = 1 - (1 - t) * (1 - t); // ease-out
      audio.volume = Math.min(1, Math.max(0, start + (end - start) * eased));
      if (t < 1) fadeRaf.current = requestAnimationFrame(step);
      else onDone?.();
    };
    fadeRaf.current = requestAnimationFrame(step);
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (unmuted) {
      fadeTo(0, () => audio.pause());
      setUnmuted(false);
    } else {
      audio.volume = 0;
      // play() — у тому ж кліку, інакше iOS Safari заблокує звук
      audio.play().then(
        () => fadeTo(volume || DEFAULT_VOLUME),
        () => setUnmuted(false),
      );
      setUnmuted(true);
    }
  };

  const onSlide = (v: number) => {
    setVolume(v);
    if (fadeRaf.current) cancelAnimationFrame(fadeRaf.current);
    if (audioRef.current && unmuted) audioRef.current.volume = v / 100;
    try {
      sessionStorage.setItem(STORAGE_VOLUME, String(v));
    } catch {
      /* приватний режим */
    }
  };

  const showQuiet = !unmuted || volume === 0;

  return { hostRef, ready: true, unmuted, volume, toggle, onSlide, showQuiet };
}

/** Стилі анімованих «нот» і повзунка гучності. */
export const MUSIC_CSS = `
        .bg-note-bar { height: 4px; animation: note-bounce 0.8s ease-in-out infinite; }
        @keyframes note-bounce { 0%, 100% { height: 3px; } 50% { height: 8px; } }
        @media (prefers-reduced-motion: reduce) { .bg-note-bar { animation: none; height: 5px; } }

        .volume-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 84px;
          height: 14px;
          margin-right: 12px;
          background: transparent;
          cursor: pointer;
        }
        .volume-slider::-webkit-slider-runnable-track {
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(to right, #df9b3b var(--pct), rgba(0,47,94,0.14) var(--pct));
        }
        .volume-slider::-moz-range-track {
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(to right, #df9b3b var(--pct), rgba(0,47,94,0.14) var(--pct));
        }
        .volume-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          height: 12px;
          width: 12px;
          border-radius: 999px;
          background: #fff2e8;
          border: 2px solid #df9b3b;
          margin-top: -4.5px;
          box-shadow: 0 2px 6px rgba(0,47,94,0.3);
          transition: transform 0.15s ease;
        }
        .volume-slider::-webkit-slider-thumb:hover,
        .volume-slider::-webkit-slider-thumb:active {
          transform: scale(1.25);
        }
        .volume-slider::-moz-range-thumb {
          height: 12px;
          width: 12px;
          border-radius: 999px;
          background: #fff2e8;
          border: 2px solid #df9b3b;
          box-shadow: 0 2px 6px rgba(0,47,94,0.3);
          transition: transform 0.15s ease;
        }
        .volume-slider::-moz-range-thumb:hover,
        .volume-slider::-moz-range-thumb:active {
          transform: scale(1.25);
        }
      `;
