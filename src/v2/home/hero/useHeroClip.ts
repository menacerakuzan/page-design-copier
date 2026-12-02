import { useQuery } from "@tanstack/react-query";
import heroVideo from "@/assets/episode-01.mp4";
import heroPoster from "@/assets/episode-01-poster.jpg";
import winterVideo from "@/assets/winter/winter-desktop.mp4";
import winterPoster from "@/assets/winter/winter-desktop-poster.jpg";
import winterVideoPhone from "@/assets/winter/winter-mobile.mp4";
import winterPosterPhone from "@/assets/winter/winter-mobile-poster.jpg";
import { loadHeroVideoSetting, type HeroClip } from "@/lib/siteSettings";
import { useWinterTheme } from "@/lib/winterTheme";
import { useZyma } from "@/v2/winter/useZyma";

/** Кольорокорекція вбудованого звичайного відео: трохи більше кольору й контрасту, легке тепло. */
const GRADE = "saturate(1.22) contrast(1.06) brightness(1.04) sepia(0.08)";

/** Вбудовані відео (лежать у коді) — показуємо, коли в адмінці нічого не завантажено. */
const BUILTIN: Record<"normal" | "winter", Required<HeroClip>> = {
  normal: { video: heroVideo, poster: heroPoster, videoMobile: heroVideo, posterMobile: heroPoster },
  winter: { video: winterVideo, poster: winterPoster, videoMobile: winterVideoPhone, posterMobile: winterPosterPhone },
};

export type HeroClipChoice = {
  /** undefined — ще не відомо, що показувати (не починаємо вантажити зайве). */
  src?: string;
  poster?: string;
  /** CSS-фільтр — лише для вбудованого звичайного відео, решта вже з «запеченими» кольорами. */
  filter?: string;
};

/** Вибір відео (чиста функція — для тестів): набір з адмінки, якщо в ньому є відео для ПК, інакше вбудований. */
export function pickHeroClip(custom: HeroClip | undefined, kind: "normal" | "winter", desktop: boolean): HeroClipChoice {
  if (custom?.video) {
    return desktop
      ? { src: custom.video, poster: custom.poster }
      : { src: custom.videoMobile ?? custom.video, poster: custom.posterMobile ?? custom.poster };
  }
  const b = BUILTIN[kind];
  return {
    src: desktop ? b.video : b.videoMobile,
    poster: desktop ? b.poster : b.posterMobile,
    filter: kind === "normal" ? GRADE : undefined,
  };
}

/**
 * Яке відео показати на першому екрані головної.
 *
 * Пріоритет: відео з адмінки (Сайт → Відео на головній) → вбудоване з коду.
 * Зимове — поки ввімкнена зимова тема. Поки не відомо, чи ввімкнена тема і що
 * в налаштуваннях, нічого не вантажимо — інакше браузер почав би качати одне
 * відео й одразу кинув би його заради іншого.
 */
export function useHeroClip(desktop: boolean): HeroClipChoice {
  const zyma = useZyma();
  const winterKnown = useWinterTheme().ready || zyma;
  const { data: setting, isPending } = useQuery({
    queryKey: ["site-settings", "hero-video"],
    queryFn: loadHeroVideoSetting,
    staleTime: 5 * 60_000,
  });
  if (!winterKnown || isPending) return {};
  const kind = zyma ? "winter" : "normal";
  return pickHeroClip(setting?.[kind], kind, desktop);
}
