import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ExternalLink, Film, Image as ImageIcon, Link2, Loader2, RotateCcw, Save, Snowflake, Trash2, Upload } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { uploadMedia } from "@/data/storage";
import {
  cleanMediaUrl, loadHeroVideoSetting, saveHeroVideoSetting,
  type HeroClip, type HeroVideoSetting,
} from "@/lib/siteSettings";

type ShowToast = (msg: string, ok?: boolean) => void;
type Kind = "video" | "image";

/*
 * Сайт → Відео на головній. Два набори: звичайне відео і зимове (поки ввімкнена
 * зимова тема). Порожній набір = вбудоване відео з коду, тож сайт ніколи не
 * лишається без відео. Зміни зберігаються лише кнопкою «Зберегти».
 *
 * Адмінка НЕ стискає відео — файл іде на сайт як є і його качає кожен відвідувач
 * головної. Тому перевіряємо тип і вагу, а великі файли завантажуємо лише після
 * підтвердження.
 */

const MB = 1024 * 1024;
const LIMITS: Record<Kind, { types: string[]; ext: RegExp; accept: string; warn: number; max: number }> = {
  video: { types: ["video/mp4", "video/webm"], ext: /\.(mp4|webm)$/i, accept: "video/mp4,video/webm", warn: 20 * MB, max: 100 * MB },
  image: { types: ["image/jpeg", "image/png", "image/webp"], ext: /\.(jpe?g|png|webp)$/i, accept: "image/jpeg,image/png,image/webp", warn: 0.6 * MB, max: 5 * MB },
};

const fmtMB = (bytes: number) => (bytes >= MB ? `${(bytes / MB).toFixed(1)} МБ` : `${Math.round(bytes / 1024)} КБ`);
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Вага файлу за посиланням (HEAD). Якщо сервер не відповідає — просто не показуємо. */
function useRemoteSize(url?: string) {
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    setSize(null);
    if (!url) return;
    const ctrl = new AbortController();
    fetch(url, { method: "HEAD", signal: ctrl.signal })
      .then((r) => {
        const n = Number(r.headers.get("content-length"));
        if (r.ok && n > 0) setSize(n);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [url]);
  return size;
}

/** Одне поле: відео або картинка — завантажити файл, вставити посилання, переглянути, прибрати. */
function MediaSlot({ label, hint, kind, value, onChange, tall = false, showToast }: {
  label: string;
  hint: string;
  kind: Kind;
  value?: string;
  onChange: (v: string | undefined) => void;
  /** Вертикальний перегляд (телефонні поля). */
  tall?: boolean;
  showToast: ShowToast;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [draft, setDraft] = useState("");
  const [meta, setMeta] = useState<{ w: number; h: number; dur?: number } | null>(null);
  const remoteSize = useRemoteSize(value);
  const lim = LIMITS[kind];

  useEffect(() => setMeta(null), [value]);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!lim.types.includes(file.type) && !lim.ext.test(file.name)) {
      showToast(kind === "video" ? "Потрібне відео MP4 (H.264) або WebM" : "Потрібна картинка JPG, PNG або WebP", false);
      return;
    }
    if (file.size > lim.max) {
      showToast(`Файл ${fmtMB(file.size)} — завеликий (максимум ${fmtMB(lim.max)}). Спершу стисніть його.`, false);
      return;
    }
    if (file.size > lim.warn) {
      const ok = window.confirm(
        `Файл важить ${fmtMB(file.size)}. Його качатиме кожен відвідувач головної, сторінка відкриватиметься повільно, особливо з телефона.\n\nРекомендовано: ${kind === "video" ? "до 15 МБ" : "до 300 КБ"}. Все одно завантажити?`,
      );
      if (!ok) return;
    }
    setProgress(0);
    try {
      const url = await uploadMedia(file, setProgress);
      onChange(url);
      showToast("Файл завантажено — не забудьте зберегти");
    } catch (err) {
      showToast((err as Error)?.message ?? "Помилка завантаження файлу", false);
    } finally {
      setProgress(null);
    }
  };

  const applyLink = () => {
    const url = cleanMediaUrl(draft);
    if (!url) {
      showToast("Посилання має починатися з https:// або /", false);
      return;
    }
    onChange(url);
    setLinkMode(false);
    setDraft("");
  };

  const big = remoteSize !== null && remoteSize > lim.warn;
  const huge = meta && kind === "video" && Math.max(meta.w, meta.h) > 2600;

  return (
    <div className="rounded-2xl border border-[#002f5e]/12 bg-white p-3">
      <div className="mb-2 flex items-center gap-2 text-[#002f5e]">
        {kind === "video" ? <Film className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
        <span className="text-[14px] font-medium">{label}</span>
      </div>

      {value ? (
        <div className={`relative overflow-hidden rounded-xl bg-[#001a35] ${tall ? "mx-auto aspect-[9/16] max-h-[260px]" : "aspect-video"}`}>
          {kind === "video" ? (
            <video
              key={value}
              src={value}
              muted
              loop
              playsInline
              autoPlay
              preload="metadata"
              onLoadedMetadata={(e) => setMeta({ w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight, dur: e.currentTarget.duration })}
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              key={value}
              src={value}
              alt=""
              onLoad={(e) => setMeta({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => fileRef.current?.click()}
          className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#002f5e]/20 text-[13px] text-[#002f5e]/70 transition hover:border-[#002f5e]/40 hover:text-[#002f5e] ${tall ? "aspect-[9/16] max-h-[260px]" : "aspect-video"}`}
        >
          <Upload className="h-5 w-5" />
          Завантажити файл
        </button>
      )}

      {progress !== null && (
        <div className="mt-2 flex items-center gap-2 text-[12px] text-[#002f5e]/70">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#002f5e]/10">
            <div className="h-full bg-[#002f5e] transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          {progress}%
        </div>
      )}

      {value && (meta || remoteSize !== null) && (
        <p className="mt-2 text-[12px] text-[#002f5e]/70">
          {[meta && `${meta.w}×${meta.h}`, meta?.dur && fmtTime(meta.dur), remoteSize !== null && fmtMB(remoteSize)].filter(Boolean).join(" · ")}
        </p>
      )}
      {(big || huge) && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-[#9f1f47]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {big ? "Важкий файл — головна вантажитиметься повільно." : "Завелике розширення — достатньо 1920 px по довшому боці."}
        </p>
      )}
      <p className="mt-1.5 text-[12px] text-[#002f5e]/55">{hint}</p>

      {linkMode ? (
        <div className="mt-2 flex gap-1.5">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyLink()}
            placeholder="https://…"
            className="min-w-0 flex-1 rounded-lg border border-[#002f5e]/15 px-2.5 py-1.5 text-[13px] text-[#002f5e] focus:border-[#002f5e]/40 focus:outline-none"
          />
          <button type="button" onClick={applyLink} className="rounded-lg bg-[#002f5e] px-2.5 text-[12px] text-[#fff2e8]">OK</button>
          <button type="button" onClick={() => setLinkMode(false)} className="rounded-lg px-2 text-[12px] text-[#002f5e]/70">Скасувати</button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
          {value && (
            <button type="button" disabled={progress !== null} onClick={() => fileRef.current?.click()} className="flex items-center gap-1 rounded-lg border border-[#002f5e]/15 px-2.5 py-1.5 text-[#002f5e] hover:bg-[#002f5e]/5">
              <Upload className="h-3.5 w-3.5" /> Замінити
            </button>
          )}
          <button type="button" onClick={() => { setDraft(value ?? ""); setLinkMode(true); }} className="flex items-center gap-1 rounded-lg border border-[#002f5e]/15 px-2.5 py-1.5 text-[#002f5e] hover:bg-[#002f5e]/5">
            <Link2 className="h-3.5 w-3.5" /> Посилання
          </button>
          {value && (
            <button type="button" onClick={() => onChange(undefined)} className="flex items-center gap-1 rounded-lg border border-[#9f1f47]/20 px-2.5 py-1.5 text-[#9f1f47] hover:bg-[#9f1f47]/5">
              <Trash2 className="h-3.5 w-3.5" /> Прибрати
            </button>
          )}
        </div>
      )}
      <input ref={fileRef} type="file" accept={lim.accept} className="hidden" onChange={pick} />
    </div>
  );
}

/** Набір: відео й заставка для ПК і для телефона. */
function ClipEditor({ title, desc, icon, clip, onChange, showToast }: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  clip: HeroClip;
  onChange: (c: HeroClip) => void;
  showToast: ShowToast;
}) {
  const set = (k: keyof HeroClip) => (v: string | undefined) => {
    const next = { ...clip };
    if (v) next[k] = v;
    else delete next[k];
    onChange(next);
  };
  const custom = !!clip.video;
  const orphan = !clip.video && (clip.videoMobile || clip.poster || clip.posterMobile);
  return (
    <section className="rounded-3xl border border-[#002f5e]/12 bg-[#fff2e8]/40 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#002f5e] text-[#fff2e8]">{icon}</span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold text-[#002f5e]">{title}</h3>
          <p className="text-[13px] text-[#002f5e]/70">{desc}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[12px] font-medium ${custom ? "bg-[#002f5e] text-[#fff2e8]" : "bg-[#002f5e]/8 text-[#002f5e]/75"}`}>
          {custom ? "Зараз: завантажене" : "Зараз: вбудоване з коду"}
        </span>
      </div>
      {orphan && (
        <p className="mb-3 flex items-start gap-1.5 rounded-xl bg-[#9f1f47]/8 px-3 py-2 text-[13px] text-[#9f1f47]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Без відео для ПК цей набір не працює — на сайті лишиться вбудоване відео.
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <MediaSlot label="Відео для ПК *" hint="MP4 (H.264), без звуку, ~1920 px, до 15 МБ." kind="video" value={clip.video} onChange={set("video")} showToast={showToast} />
        <MediaSlot label="Заставка для ПК" hint="Перший кадр відео, JPG ~1920 px, до 300 КБ. Видно, поки відео вантажиться." kind="image" value={clip.poster} onChange={set("poster")} showToast={showToast} />
        <MediaSlot label="Відео для телефона" hint="Необов'язково. Вертикальна середина кадру (~9:16), до 6 МБ. Якщо порожньо — те саме, що на ПК." kind="video" value={clip.videoMobile} onChange={set("videoMobile")} tall showToast={showToast} />
        <MediaSlot label="Заставка для телефона" hint="Необов'язково. Перший кадр телефонного відео." kind="image" value={clip.posterMobile} onChange={set("posterMobile")} tall showToast={showToast} />
      </div>
    </section>
  );
}

const same = (a: HeroVideoSetting, b: HeroVideoSetting) => JSON.stringify(a) === JSON.stringify(b);

export default function HeroVideoAdmin({ showToast }: { showToast: ShowToast }) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<HeroVideoSetting | null>(null);
  const [draft, setDraft] = useState<HeroVideoSetting | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadHeroVideoSetting().then((s) => {
      setSaved(s);
      setDraft(s);
    });
  }, []);

  const dirty = !!saved && !!draft && !same(saved, draft);

  // Не загубити незбережене при закритті вкладки
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  if (!draft || !saved) {
    return <div className="flex justify-center py-20"><span className="h-8 w-8 animate-spin rounded-full border-2 border-[#002f5e] border-t-transparent" /></div>;
  }

  const save = async () => {
    setSaving(true);
    try {
      await saveHeroVideoSetting(draft);
      setSaved(draft);
      await queryClient.invalidateQueries({ queryKey: ["site-settings", "hero-video"] });
      showToast("Відео на головній збережено");
    } catch (e) {
      showToast((e as { message?: string })?.message ?? "Не вдалося зберегти", false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[920px] pb-24">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#002f5e] text-[#fff2e8]"><Film className="h-5 w-5" /></span>
        <div>
          <h2 className="text-[22px] font-semibold text-[#002f5e]">Відео на головній</h2>
          <p className="text-[13px] text-[#002f5e]/70">Фонове відео першого екрана. Якщо нічого не завантажено — показується вбудоване відео з коду сайту.</p>
        </div>
      </div>

      <div className="mb-5 rounded-2xl border border-[#df9b3b]/40 bg-[#df9b3b]/10 p-4 text-[13px] text-[#002f5e]/85">
        <p className="mb-1.5 font-semibold text-[#002f5e]">Як підготувати відео</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Адмінка <b>не стискає</b> відео — файл іде на сайт як є, і його качає кожен відвідувач головної. Оригінал із телефона чи дрона (сотні МБ) завантажувати не можна.</li>
          <li>Формат: MP4 (H.264), <b>без звуку</b>, 1920 px по ширині, 25–30 кадрів/с, до 15 МБ. Відео з iPhone у HDR перед стисненням треба перевести у звичайні кольори (SDR), інакше вийде сіре й бліде.</li>
          <li>По центру кадру — герб і «Досліджуй Одещину», зверху — шапка, поверх відео — легке затемнення. Головне в кадрі краще тримати не в центрі.</li>
          <li>На телефоні видно лише вертикальну середину кадру — окремий легкий файл для телефона заощадить людям трафік.</li>
        </ul>
      </div>

      <div className="grid gap-5">
        <ClipEditor
          title="Звичайне відео"
          desc="Показується весь рік."
          icon={<Film className="h-5 w-5" />}
          clip={draft.normal}
          onChange={(normal) => setDraft({ ...draft, normal })}
          showToast={showToast}
        />
        <ClipEditor
          title="Зимове відео"
          desc="Замість звичайного, поки ввімкнена зимова тема (Сайт → Зимова тема)."
          icon={<Snowflake className="h-5 w-5" />}
          clip={draft.winter}
          onChange={(winter) => setDraft({ ...draft, winter })}
          showToast={showToast}
        />
      </div>

      {/* Панель збереження — прилипає знизу, поки є незбережені зміни */}
      <div className={`sticky bottom-4 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border p-3 shadow-[0_12px_32px_-16px_rgba(0,47,94,0.45)] transition ${dirty ? "border-[#002f5e]/20 bg-white" : "border-transparent bg-transparent shadow-none"}`}>
        {dirty && <span className="text-[13px] font-medium text-[#9f1f47]">Є незбережені зміни</span>}
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[13px] text-[#002f5e]/70 hover:text-[#002f5e]">
          <ExternalLink className="h-4 w-4" /> Відкрити головну
        </a>
        <div className="ml-auto flex gap-2">
          <button type="button" disabled={!dirty || saving} onClick={() => setDraft(saved)} className="flex items-center gap-1.5 rounded-xl border border-[#002f5e]/15 px-4 py-2 text-[14px] text-[#002f5e] transition hover:bg-[#002f5e]/5 disabled:opacity-40">
            <RotateCcw className="h-4 w-4" /> Скасувати
          </button>
          <button type="button" disabled={!dirty || saving} onClick={save} className="flex items-center gap-1.5 rounded-xl bg-[#002f5e] px-5 py-2 text-[14px] font-medium text-[#fff2e8] transition hover:bg-[#9f1f47] disabled:opacity-40">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Зберегти
          </button>
        </div>
      </div>
    </div>
  );
}
