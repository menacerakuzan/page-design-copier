import "@/v2/v2.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Home,
  Map,
  Menu,
  Route as RouteIcon,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useBasket } from "@/lib/basketContext";
import { useLang } from "@/lib/langContext";
import { useMusic } from "@/v2/lib/music";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import { useV2 } from "@/v2/i18n";
import { EASE, Logo, Shield } from "./ui";
import { SearchBox } from "./SearchBox";
import { SnowToggle } from "@/v2/winter/SnowToggle";

export const NAV = [
  { to: "/districts", key: "navDistricts" },
  { to: "/marshruty", key: "navRoutes" },
  { to: "/podiyi", key: "navAfisha" },
  { to: "/types", key: "navTypes" },
  { to: "/hidy", key: "navGuides" },
  { to: "/info", key: "navInfo" },
] as const;

export function LangSwitch({ dark }: { dark: boolean }) {
  const { lang, setLang, t } = useV2();
  return (
    <div
      role="group"
      aria-label={t("lang")}
      className={`flex rounded-full p-1 text-[13px] font-semibold ${dark ? "bg-o-sand/15" : "bg-o-sea/[0.07]"}`}
    >
      {(["uk", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2.5 py-1 uppercase transition-colors ${lang === l ? (dark ? "bg-o-sand text-o-sea" : "bg-o-sea text-o-sand") : "opacity-70 hover:opacity-100"}`}
        >
          {l === "uk" ? "UA" : "EN"}
        </button>
      ))}
    </div>
  );
}

/** Висота шапки разом із верхнім відступом — стільки місця лишаємо під нею на сторінці. */
export const HEADER_SPACE = "h-[76px] sm:h-[84px]";

/** Кнопка фонової музики в шапці: та сама пісня, що й у хіро головної (спільний плеєр). */
function MusicToggle({ dark }: { dark: boolean }) {
  const { t } = useLang();
  const { ready, unmuted, toggle, showQuiet } = useMusic();
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!ready}
      aria-label={unmuted ? t("musicOff") : t("musicOn")}
      aria-pressed={unmuted}
      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${dark ? "hover:bg-o-sand/15" : "hover:bg-o-sea/[0.07]"}`}
    >
      {showQuiet ? (
        <VolumeX className="h-[19px] w-[19px]" aria-hidden="true" />
      ) : (
        <span className="relative flex items-center justify-center">
          <Volume2 className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="absolute -right-1 -top-1 flex items-end gap-[1.5px]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="bg-note-bar w-[2px] rounded-full bg-o-sun" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        </span>
      )}
    </button>
  );
}

/**
 * Шапка: після прокрутки стає пісочною «пігулкою» з розмиттям фону.
 * Угорі сторінки — прозора: над відео/фото світлий текст (overHero), на
 * кремових сторінках — темний. На мобільному — лого + музика + пошук + меню
 * (основна навігація — у плаваючому доку знизу).
 *
 * Шапка фіксована, тож на звичайних сторінках під нею лишаємо порожнє місце
 * (HEADER_SPACE); над хіро на весь екран — ні, вона лягає поверх нього.
 */
export function Header({
  revealAfterHero = false,
  overHero = false,
}: {
  /** Над першим екраном є власна шапка-«бровь» — ця з'являється лише після нього. */
  revealAfterHero?: boolean;
  /** Сторінка починається з темного хіро на весь екран — шапка лягає поверх нього. */
  overHero?: boolean;
}) {
  const { t, lang } = useV2();
  const { count } = useBasket();
  const [scrolled, setScrolled] = useState(false);
  const [past, setPast] = useState(!revealAfterHero);
  // Телефон: при гортанні вниз шапка ховається (лишається лише док), при гортанні вгору — повертається.
  const [tucked, setTucked] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // Схована шапка не повинна ловити фокус клавіатури.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    if (past) el.removeAttribute("inert");
    else el.setAttribute("inert", "");
  }, [past]);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 1023px)");
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      // З якого місця шапка ховається при гортанні вниз. На головній — з того ж
      // місця, де вона з'являється (кінець відео), інакше між цими порогами вона
      // на мить виїжджала, хоч користувач гортав униз.
      const hideFrom = revealAfterHero ? vh * 0.8 : vh;
      setScrolled(y > 40);
      if (!phone.matches || y <= hideFrom) {
        setTucked(false);
        last = y;
      } else if (y > last) {
        setTucked(true);
        last = y;
      } else if (last - y >= 8) {
        // Невеликий поріг угору, щоб шапка не смикалась від тремтіння пальця.
        setTucked(false);
        last = y;
      }
      setPast(!revealAfterHero || y > vh * 0.8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [revealAfterHero]);

  // Світлий текст — лише поки шапка прозора над темним першим екраном.
  const dark = !scrolled && (overHero || revealAfterHero);
  // Стабільні колбеки: useDialogA11y перезапускає ефект при зміні onClose.
  const closeMenu = useCallback(() => setMenu(false), []);
  const closeSearch = useCallback(() => setSearch(false), []);

  return (
    // display:contents — обгортка не впливає на розкладку, але дає стилі нового
    // дизайну (.v2) і на старих сторінках, де кореня .v2 ще немає.
    <div className="v2 contents">
      {/* Safari 26 фарбує системні панелі кольором fixed-елемента біля краю
          екрана (якщо він займає майже всю ширину). Тому сам <header> лишаємо
          порожнім і нульової висоти, а видиму «пігулку» кладемо в absolute-дитину:
          такі діти Safari не семплить, і панелі лишаються «прозорими»
          (див. github.com/andesco/safari-color-tinting). */}
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50" onFocusCapture={() => setTucked(false)}>
        <div
          // Схована (до кінця відео або підібрана при гортанні вниз) — повністю
          // невидима: інакше її тінь звисала з-за краю екрана смужкою в «тіні» Safari.
          // visibility у transition — щоб при ховання вона зникала після анімації.
          // Відомо: після першої появи пігулки Safari 26 на iPhone заливає верхню
          // панель суцільно кремовим і вже не повертає «тінь» — прийнято свідомо,
          // щоб шапка поверталась при гортанні вгору.
          className={`absolute inset-x-3 top-3 transition-[transform,opacity,visibility] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inset-x-5 sm:top-4 ${past && !tucked ? "" : "pointer-events-none invisible -translate-y-[140%] opacity-0"}`}
        >
        <div
          className={`mx-auto flex max-w-[1280px] items-center justify-between gap-4 rounded-full py-2 pl-5 pr-2 transition-all duration-500 ${
            scrolled
              ? // Розмиття під шапкою — лише на ПК: на телефоні воно дороге для GPU при
                // гортанні, тож там пігулка майже непрозора (на око майже без різниці).
                "bg-o-sand/[0.96] text-o-sea shadow-[0_12px_40px_-18px_rgba(0,30,70,0.45)] ring-1 ring-o-sea/[0.06] lg:bg-o-sand/85 lg:backdrop-blur-xl"
              : dark
                ? "bg-transparent text-o-sand"
                : "bg-transparent text-o-sea"
          }`}
        >
          <Logo />

          <nav aria-label={lang === "en" ? "Main navigation" : "Основна навігація"} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    className={`relative flex flex-col items-center rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${dark ? "hover:bg-o-sand/15" : "hover:bg-o-sea/[0.07]"}`}
                  >
                    {({ isActive }) => (
                      <>
                        {t(n.key)}
                        {/* Поточний розділ — крапка під назвою */}
                        {isActive && (
                          <span className={`absolute bottom-0.5 h-1 w-1 rounded-full ${dark ? "bg-o-sun" : "bg-o-wine"}`} aria-hidden="true" />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <SnowToggle
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${dark ? "hover:bg-o-sand/15" : "hover:bg-o-sea/[0.07]"}`}
            />
            <MusicToggle dark={dark} />
            <button
              type="button"
              onClick={() => setSearch(true)}
              aria-label={t("search")}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${dark ? "hover:bg-o-sand/15" : "hover:bg-o-sea/[0.07]"}`}
            >
              <Search className="h-[19px] w-[19px]" aria-hidden="true" />
            </button>
            <div className="hidden sm:block">
              <LangSwitch dark={dark} />
            </div>
            <Link
              to="/koshyk"
              className={`relative hidden items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold transition-colors lg:inline-flex ${
                dark
                  ? "bg-o-sand text-o-sea hover:bg-o-sun"
                  : "bg-o-sea text-o-sand hover:bg-o-wine"
              }`}
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              {t("myTrip")}
              {count > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-o-wine px-1 text-[11px] text-o-sand">
                  {count}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label={t("menu")}
              aria-expanded={menu}
              className={`flex h-10 w-10 items-center justify-center rounded-full lg:hidden ${dark ? "bg-o-sand/15" : "bg-o-sea/[0.07]"}`}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && <MobileMenu onClose={closeMenu} />}
      </AnimatePresence>
      <AnimatePresence>
        {search && <SearchOverlay onClose={closeSearch} />}
      </AnimatePresence>
      {!revealAfterHero && !overHero && <div className={HEADER_SPACE} aria-hidden="true" />}
    </div>
  );
}

export function MobileMenu({ onClose }: { onClose: () => void }) {
  const { t } = useV2();
  const ref = useDialogA11y(true, onClose);
  const extra = [
    { to: "/poblizu", key: "navNearby" },
    { to: "/asystent", key: "navAssistant" },
    { to: "/koshyk", key: "myTrip" },
  ] as const;
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={t("menu")}
      initial={{ clipPath: "circle(0% at calc(100% - 40px) 40px)" }}
      animate={{ clipPath: "circle(150% at calc(100% - 40px) 40px)" }}
      exit={{ clipPath: "circle(0% at calc(100% - 40px) 40px)" }}
      transition={{ duration: 0.6, ease: EASE }}
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-o-sea px-6 pb-10 pt-5 text-o-sand"
    >
      <div className="flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-o-sand/15"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <nav aria-label={t("menu")} className="mt-10">
        <ul className="space-y-1">
          {[...NAV, ...extra].map((n, i) => (
            <motion.li
              key={n.to}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.04, ease: EASE, duration: 0.5 }}
            >
              <Link
                to={n.to}
                onClick={onClose}
                className="group flex items-baseline gap-4 border-b border-o-sand/10 py-3 text-[30px] font-bold leading-tight"
              >
                <span className="w-6 text-[12px] font-medium text-o-sun">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="transition-colors group-hover:text-o-sun">
                  {t(n.key)}
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto flex items-center justify-between pt-10">
        <LangSwitch dark />
        <Shield className="h-12 w-10 text-o-sun/60" />
      </div>
    </motion.div>
  );
}

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { t } = useV2();
  const ref = useDialogA11y(true, onClose);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-o-deep/60 px-4 pt-24 backdrop-blur-md"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={t("search")}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="mx-auto max-w-[720px]"
      >
        <div className="mb-4 flex items-center justify-between text-o-sand">
          <p className="text-[14px] opacity-80">{t("searchHint")}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-o-sand/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <SearchBox variant="overlay" autoFocus onNavigate={onClose} />
      </motion.div>
    </motion.div>
  );
}

/** Плаваючий док на мобільному: 5 найчастіших дій під великим пальцем. */
export function MobileDock() {
  const { t } = useV2();
  const { count } = useBasket();
  const items = [
    { to: "/", key: "home", Icon: Home, end: true },
    { to: "/districts", key: "navDistricts", Icon: Map },
    { to: "/asystent", key: "navAssistant", Icon: Sparkles, primary: true },
    { to: "/marshruty", key: "navRoutes", Icon: RouteIcon },
    { to: "/koshyk", key: "myTrip", Icon: Heart, badge: count },
  ] as const;
  return (
    <div className="v2 contents">
    {/* Як і в шапці: сам fixed-<nav> порожній, видимий док — absolute-дитина,
        щоб Safari 26 не заливав нижню панель браузера кольором доку. */}
    <nav aria-label={t("menu")} className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <ul className="absolute inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] mx-auto flex max-w-[440px] items-center justify-between rounded-[26px] bg-o-sand/[0.97] px-2 py-2 text-o-sea shadow-[0_-6px_24px_-12px_rgba(0,30,70,0.35)] ring-1 ring-o-sea/10">
        {items.map(({ to, key, Icon, ...rest }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={"end" in rest}
              className={({ isActive }) =>
                `relative mx-auto flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[10.5px] font-medium transition-colors ${
                  "primary" in rest
                    ? ""
                    : isActive
                      ? "text-o-wine"
                      : "text-o-sea/60"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {"primary" in rest ? (
                    <span className="-mt-1 flex h-11 w-11 items-center justify-center rounded-full bg-o-wine text-o-sand shadow-[0_8px_18px_-8px_rgba(159,31,71,0.9)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  ) : (
                    <Icon className="h-[21px] w-[21px]" aria-hidden="true" />
                  )}
                  <span className={"primary" in rest ? "sr-only" : ""}>
                    {t(key)}
                  </span>
                  {!("primary" in rest) && isActive && (
                    <span
                      className="absolute -bottom-1 h-1 w-1 rounded-full bg-current"
                      aria-hidden="true"
                    />
                  )}
                  {"badge" in rest && rest.badge > 0 && (
                    <span className="absolute right-[18%] top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-o-sun px-1 text-[10px] font-bold text-o-winedeep">
                      {rest.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
    </div>
  );
}
