import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Img } from "@/components/Img";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import { useLang } from "@/lib/langContext";

export type LightboxImage = { url: string; title?: string; video?: boolean; poster?: string };

/**
 * Повноекранний перегляд фото галереї — клік по картці відкриває оригінал
 * на весь екран з плавною анімацією (масштаб + fade), заокругленими краями
 * та стрілками гортання, якщо фото в галереї декілька. Той самий стиль, що
 * й у вже наявного оверлею для reel-фото на сторінці об'єкта.
 *
 * Рендериться порталом у <body>: сторінки v2 кладуть контент у <main class="isolate">,
 * і без порталу z-[91] діяв лише всередині main — фіксована шапка (z-50) лежала
 * поверх лайтбокса й перехоплювала кліки по хрестику.
 * Анімуються лише opacity/transform (без backdrop-blur на весь екран — він
 * перемальовував усю сторінку щокадру й давав ривки).
 */
export const GalleryLightbox = ({
  images,
  index,
  onClose,
  onNavigate,
}: {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) => {
  const { t } = useLang();
  const open = index !== null;
  const current = open ? images[index] : null;
  const hasMultiple = images.length > 1;

  // Esc, пастка фокуса, повернення фокуса й блокування скролу — спільні для
  // всіх модалок (useDialogA11y). Тут лишаються тільки стрілки ←/→, бо
  // гортання фото специфічне саме для лайтбокса.
  const dialogRef = useDialogA11y(open, onClose);

  useEffect(() => {
    if (!open || !hasMultiple) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onNavigate(((index as number) + 1) % images.length);
      if (e.key === "ArrowLeft") onNavigate(((index as number) - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, index, images.length, hasMultiple, onNavigate]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && current && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-[90] cursor-zoom-out bg-black/90 will-change-[opacity]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={current.title ? `${t("viewPhoto")}: ${current.title}` : t("viewPhoto")}
            className="fixed inset-0 z-[91] flex items-center justify-center p-4 cursor-zoom-out will-change-transform md:p-10"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.url}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative max-h-[88vh] max-w-[92vw] cursor-default"
              >
                {current.video ? (
                  <video
                    src={current.url}
                    poster={current.poster}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[88vh] max-w-[92vw] rounded-[24px] bg-black shadow-2xl"
                  />
                ) : (
                  <Img
                    w={1400}
                    src={current.url}
                    alt={current.title ?? ""}
                    className="max-h-[88vh] max-w-[92vw] rounded-[24px] object-contain shadow-2xl"
                  />
                )}
                {current.title && (
                  <p className="mt-3 text-center text-[14px] text-white/70 font-odesa-regular">{current.title}</p>
                )}
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onClose(); }}
              aria-label={t("close")}
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 md:right-5 md:top-5"
            >
              <X className="h-5 w-5" />
            </button>

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onNavigate(((index as number) - 1 + images.length) % images.length); }}
                  aria-label={t("prevPhoto")}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 md:left-6"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onNavigate(((index as number) + 1) % images.length); }}
                  aria-label={t("nextPhoto")}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 md:right-6"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-[12px] text-white">
                  {(index as number) + 1} / {images.length}
                </span>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default GalleryLightbox;
