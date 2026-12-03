import { db } from "@/lib/apiClient";
import { env } from "@/env";
import { AdminChangeLog, ContentCardEntity } from "@/types/cms";
import { City, Details, District, PublicCity, PublicDistrict, PublicTourismObject, Region, TourismObject } from "@/types/hierarchy";

type Snapshot = {
  regions: Region[];
  districts: District[];
  cities: City[];
  objects: TourismObject[];
  contentCards: ContentCardEntity[];
};

/** Знімок для публічних сторінок: без повних описів і без карток (див. loadPublicSnapshot). */
export type PublicSnapshot = {
  regions: Region[];
  districts: PublicDistrict[];
  cities: PublicCity[];
  objects: PublicTourismObject[];
};

const tableNames = {
  regions: "regions",
  districts: "districts",
  cities: "cities",
  objects: "tourism_objects",
  contentCards: "content_cards",
  changeLogs: "admin_change_logs",
} as const;

const normalizePayload = (payload: any): Record<string, any> => {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) return payload;
  return {};
};

const mapDbCard = (row: any): ContentCardEntity => ({
  id: row.id,
  pageKey: row.page_key,
  sectionKey: row.section_key,
  cardType: row.card_type,
  title: row.title,
  titleEn: row.title_en ?? null,
  subtitle: row.subtitle ?? null,
  subtitleEn: row.subtitle_en ?? null,
  imageUrl: row.image_url ?? null,
  href: row.href ?? null,
  cityId: row.city_id ?? null,
  districtId: row.district_id ?? null,
  regionId: row.region_id ?? null,
  sortOrder: row.sort_order ?? 0,
  published: Boolean(row.published),
  payload: normalizePayload(row.payload),
});

const toDbCard = (card: ContentCardEntity) => ({
  id: card.id,
  page_key: card.pageKey,
  section_key: card.sectionKey,
  card_type: card.cardType,
  title: card.title,
  subtitle: card.subtitle,
  image_url: card.imageUrl,
  href: card.href,
  city_id: card.cityId,
  district_id: card.districtId,
  region_id: card.regionId,
  sort_order: card.sortOrder,
  published: card.published,
  payload: normalizePayload(card.payload),
});

const mapDbObject = (row: any): TourismObject => ({
  id: row.id,
  districtId: row.district_id,
  cityId: row.city_id,
  type: row.type,
  name: row.name,
  nameEn: row.name_en ?? undefined,
  slug: row.slug,
  published: Boolean(row.published),
  subtitle: row.subtitle ?? undefined,
  subtitleEn: row.subtitle_en ?? undefined,
  description: row.description ?? undefined,
  descriptionEn: row.description_en ?? undefined,
  detailedInfo: row.detailed_info ?? undefined,
  detailedInfoEn: row.detailed_info_en ?? undefined,
  imageUrl: row.image_url ?? undefined,
  videoUrl: row.video_url ?? undefined,
  mapUrl: row.map_url ?? undefined,
  latitude: row.latitude ?? undefined,
  longitude: row.longitude ?? undefined,
  address: row.address ?? undefined,
  addressEn: row.address_en ?? undefined,
  phone: row.phone ?? undefined,
  website: row.website ?? undefined,
  eventDates: row.event_dates ?? undefined,
  archiveAfter: row.archive_after ?? undefined,
  hours: row.hours ?? undefined,
  hoursEn: row.hours_en ?? undefined,
  amenities: row.amenities ?? undefined,
  amenitiesEn: row.amenities_en ?? undefined,
  tourismTypes: row.tourism_types ?? [],
  reelUrl: row.reel_url ?? undefined,
  reelImageUrl: row.reel_image_url ?? undefined,
  venueId: row.venue_id ?? undefined,
  repertoire: row.repertoire ?? undefined,
  repertoireEn: row.repertoire_en ?? undefined,
  heroFontSize: row.hero_font_size ?? undefined,
  audioUrl: row.audio_url ?? undefined,
  audioUrlEn: row.audio_url_en ?? undefined,
});

const mapDbDistrict = (row: any): District => ({
  id: row.id,
  regionId: row.region_id,
  name: row.name,
  nameEn: row.name_en ?? undefined,
  slug: row.slug,
  subtitle: row.subtitle ?? undefined,
  subtitleEn: row.subtitle_en ?? undefined,
  description: row.description ?? undefined,
  descriptionEn: row.description_en ?? undefined,
  detailedInfo: row.detailed_info ?? undefined,
  detailedInfoEn: row.detailed_info_en ?? undefined,
  imageUrl: row.image_url ?? undefined,
  videoUrl: row.video_url ?? undefined,
  reelUrl: row.reel_url ?? undefined,
  sortOrder: row.sort_order ?? 0,
  audioUrl: row.audio_url ?? undefined,
  audioUrlEn: row.audio_url_en ?? undefined,
});

const mapDbCity = (row: any): City => ({
  id: row.id,
  districtId: row.district_id,
  name: row.name,
  nameEn: row.name_en ?? undefined,
  slug: row.slug,
  settlementType: row.settlement_type ?? undefined,
  subtitle: row.subtitle ?? undefined,
  subtitleEn: row.subtitle_en ?? undefined,
  description: row.description ?? undefined,
  descriptionEn: row.description_en ?? undefined,
  detailedInfo: row.detailed_info ?? undefined,
  detailedInfoEn: row.detailed_info_en ?? undefined,
  imageUrl: row.image_url ?? undefined,
  videoUrl: row.video_url ?? undefined,
  reelUrl: row.reel_url ?? undefined,
  weatherCityName: row.weather_city_name ?? undefined,
  sortOrder: row.sort_order ?? 0,
  audioUrl: row.audio_url ?? undefined,
  audioUrlEn: row.audio_url_en ?? undefined,
});

/**
 * Колонки з міграції 20261203 (detailed_info_en міст/районів, repertoire_en) пишемо
 * лише коли є значення: на базі без міграції запис невідомої колонки ламав би
 * збереження, а так усе працює і до, і після неї.
 */
const optionalCol = (col: string, value: string | undefined) => (value ? { [col]: value } : {});

const toDbObject = (obj: TourismObject) => ({
  id: obj.id,
  district_id: obj.districtId,
  city_id: obj.cityId,
  type: obj.type,
  name: obj.name,
  slug: obj.slug,
  published: obj.published,
  subtitle: obj.subtitle ?? null,
  description: obj.description ?? null,
  detailed_info: obj.detailedInfo ?? null,
  image_url: obj.imageUrl ?? null,
  video_url: obj.videoUrl ?? null,
  reel_url: obj.reelUrl ?? null,
  map_url: obj.mapUrl ?? null,
  latitude: obj.latitude ?? null,
  longitude: obj.longitude ?? null,
  address: obj.address ?? null,
  phone: obj.phone ?? null,
  website: obj.website ?? null,
  event_dates: obj.eventDates ?? null,
  // Колонка з міграції 20261029; поки поле не чіпали — не шлемо його взагалі,
  // щоб збереження не падало на базі, де міграцію ще не застосовано.
  ...(obj.archiveAfter !== undefined ? { archive_after: obj.archiveAfter || null } : {}),
  hours: obj.hours ?? null,
  amenities: obj.amenities ?? null,
  tourism_types: obj.tourismTypes ?? [],
  name_en: obj.nameEn ?? null,
  subtitle_en: obj.subtitleEn ?? null,
  description_en: obj.descriptionEn ?? null,
  detailed_info_en: obj.detailedInfoEn ?? null,
  address_en: obj.addressEn ?? null,
  hours_en: obj.hoursEn ?? null,
  amenities_en: obj.amenitiesEn ?? null,
  reel_image_url: obj.reelImageUrl ?? null,
  venue_id: obj.venueId ?? null,
  repertoire: obj.repertoire ?? null,
  ...optionalCol("repertoire_en", obj.repertoireEn),
  hero_font_size: obj.heroFontSize ?? null,
  audio_url: obj.audioUrl ?? null,
  audio_url_en: obj.audioUrlEn ?? null,
});

const mapDbChange = (row: any): AdminChangeLog => ({
  id: row.id,
  entityType: row.entity_type,
  entityId: row.entity_id,
  action: row.action,
  beforeData: row.before_data ?? null,
  afterData: row.after_data ?? null,
  actorEmail: row.actor_email ?? null,
  createdAt: row.created_at,
});

const entityTableMap: Record<string, string> = {
  tourism_object: tableNames.objects,
  content_card: tableNames.contentCards,
  region: tableNames.regions,
  district: tableNames.districts,
  city: tableNames.cities,
};

function getActorEmail() {
  // Admin auth is client-side (env), so the actor is the configured admin email.
  return env.VITE_ADMIN_EMAIL || null;
}

async function appendChangeLog(entry: {
  entityType: string;
  entityId: string;
  action: string;
  beforeData: Record<string, any> | null;
  afterData: Record<string, any> | null;
}) {
  const actorEmail = await getActorEmail();
  const { error } = await db.from(tableNames.changeLogs).insert({
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    action: entry.action,
    before_data: entry.beforeData,
    after_data: entry.afterData,
    actor_email: actorEmail,
  });
  if (error) throw error;
}

export async function loadHierarchySnapshot(): Promise<Snapshot> {
  const [regionsRes, districtsRes, citiesRes, objectsRes, contentCardsRes] = await Promise.all([
    db.from(tableNames.regions).select("*").order("name"),
    db.from(tableNames.districts).select("*").order("sort_order").order("name"),
    db.from(tableNames.cities).select("*").order("sort_order").order("name"),
    db.from(tableNames.objects).select("*").order("name"),
    db.from(tableNames.contentCards).select("*").order("sort_order").order("title"),
  ]);

  if (regionsRes.error) throw regionsRes.error;
  if (districtsRes.error) throw districtsRes.error;
  if (citiesRes.error) throw citiesRes.error;
  if (objectsRes.error) throw objectsRes.error;
  if (contentCardsRes.error) throw contentCardsRes.error;

  return {
    regions: (regionsRes.data ?? []).map((row: any) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
    })) as Region[],
    districts: (districtsRes.data ?? []).map(mapDbDistrict) as District[],
    cities: (citiesRes.data ?? []).map(mapDbCity) as City[],
    objects: (objectsRes.data ?? []).map(mapDbObject) as TourismObject[],
    contentCards: (contentCardsRes.data ?? []).map(mapDbCard),
  };
}

/* ── Публічний (легкий) знімок ─────────────────────────────────────────── */

/** Повні описи — найважче в базі (≈⅔ ваги місць); на публічних сторінках їх довантажує loadDetails. */
const HEAVY_COLUMNS = ["detailed_info", "detailed_info_en"];

/**
 * Колонки, які читає маппер, — без важких. Рахуємо з самого маппера (проганяємо
 * його по «порожньому» рядку й записуємо, які поля він бере), а не списком
 * вручну: додали поле в маппер — воно саме потрапить і в легкий запит.
 */
type RowMapper = typeof mapDbObject | typeof mapDbCity | typeof mapDbDistrict;

const lightColumns = (map: RowMapper) => {
  const keys = new Set<string>();
  map(new Proxy({}, { get: (_t, k) => { if (typeof k === "string") keys.add(k); return undefined; } }));
  return [...keys].filter((k) => !HEAVY_COLUMNS.includes(k)).join(",");
};

/**
 * Легкий запит таблиці. Якщо він впав (напр. на базі без свіжої міграції немає
 * якоїсь колонки зі списку) — повторюємо повним select=*, тобто в найгіршому
 * випадку все працює як раніше, лише важче.
 */
async function selectLight(table: string, map: RowMapper, order: string[]) {
  const run = (cols: string) => order.reduce((q, col) => q.order(col), db.from(table).select(cols));
  let res = await run(lightColumns(map));
  if (res.error) {
    console.warn(`[snapshot] light select of ${table} failed, falling back to select=*`, res.error);
    res = await run("*");
  }
  if (res.error) throw res.error;
  return res.data ?? [];
}

/** Знімок для публічних сторінок: райони, міста й місця без повних описів; без карток. */
export async function loadPublicSnapshot(): Promise<PublicSnapshot> {
  const [regionsRes, districts, cities, objects] = await Promise.all([
    db.from(tableNames.regions).select("*").order("name"),
    selectLight(tableNames.districts, mapDbDistrict, ["sort_order", "name"]),
    selectLight(tableNames.cities, mapDbCity, ["sort_order", "name"]),
    selectLight(tableNames.objects, mapDbObject, ["name"]),
  ]);
  if (regionsRes.error) throw regionsRes.error;
  // Важкі поля прибираємо й з об'єктів (маппер ставить їх як undefined; а при
  // запасному select=* вони прийшли б повністю) — щоб знімок відповідав типу.
  const strip = <T extends object>(x: T) => {
    const o = { ...x } as Record<string, unknown>;
    delete o.detailedInfo;
    delete o.detailedInfoEn;
    return o;
  };
  return {
    regions: ((regionsRes.data ?? []) as Region[]).map(({ id, name, slug }) => ({ id, name, slug })),
    districts: districts.map((r) => strip(mapDbDistrict(r))) as PublicDistrict[],
    cities: cities.map((r) => strip(mapDbCity(r))) as PublicCity[],
    objects: objects.map((r) => strip(mapDbObject(r))) as PublicTourismObject[],
  };
}

export type DetailsKind = "object" | "city" | "district";
const detailsTable: Record<DetailsKind, string> = { object: tableNames.objects, city: tableNames.cities, district: tableNames.districts };

/**
 * Повний опис одного місця / міста / району — за slug (для місць ще й за типом:
 * slug унікальний лише в межах типу). За slug, а не id, — щоб на прямому заході
 * запит ішов паралельно зі знімком, а не після нього.
 */
export async function loadDetails(kind: DetailsKind, slug: string, type?: string): Promise<({ id: string } & Details) | null> {
  const run = (cols: string) => {
    let q = db.from(detailsTable[kind]).select(cols).eq("slug", slug);
    if (type) q = q.eq("type", type);
    return q.limit(1);
  };
  let { data, error } = await run("id,detailed_info,detailed_info_en");
  // Міста/райони на базі без міграції 20261203 ще не мають detailed_info_en.
  if (error && kind !== "object") ({ data, error } = await run("id,detailed_info"));
  if (error) throw error;
  const row = (data ?? [])[0] as { id: string; detailed_info?: string | null; detailed_info_en?: string | null } | undefined;
  if (!row) return null;
  return { id: row.id, detailedInfo: row.detailed_info ?? undefined, detailedInfoEn: row.detailed_info_en ?? undefined };
}

export async function loadPublishedContentCards(pageKey: string) {
  const { data, error } = await db
    .from(tableNames.contentCards)
    .select("*")
    .eq("page_key", pageKey)
    .eq("published", true)
    .order("sort_order")
    .order("title");
  if (error) throw error;
  return (data ?? []).map(mapDbCard);
}

export async function upsertTourismObject(obj: TourismObject) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.objects)
    .select("*")
    .eq("id", obj.id)
    .maybeSingle();
  if (beforeError) throw beforeError;

  const dbObj = toDbObject(obj);
  const { error } = await db.from(tableNames.objects).upsert(dbObj);
  if (error) throw error;

  await appendChangeLog({
    entityType: "tourism_object",
    entityId: obj.id,
    action: beforeData ? "update" : "create",
    beforeData: beforeData ?? null,
    afterData: dbObj,
  });
  return obj;
}

export async function insertTourismObject(obj: TourismObject) {
  const dbObj = toDbObject(obj);
  const { error } = await db.from(tableNames.objects).insert(dbObj);
  if (error) throw error;
  await appendChangeLog({
    entityType: "tourism_object",
    entityId: obj.id,
    action: "create",
    beforeData: null,
    afterData: dbObj,
  });
  return obj;
}

export async function deleteTourismObject(id: string) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.objects)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (beforeError) throw beforeError;

  const { error } = await db.from(tableNames.objects).delete().eq("id", id);
  if (error) throw error;
  await appendChangeLog({
    entityType: "tourism_object",
    entityId: id,
    action: "delete",
    beforeData: beforeData ?? null,
    afterData: null,
  });
}

export async function upsertContentCard(card: ContentCardEntity) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.contentCards)
    .select("*")
    .eq("id", card.id)
    .maybeSingle();
  if (beforeError) throw beforeError;

  const dbCard = toDbCard(card);
  const { error } = await db.from(tableNames.contentCards).upsert(dbCard);
  if (error) throw error;
  await appendChangeLog({
    entityType: "content_card",
    entityId: card.id,
    action: beforeData ? "update" : "create",
    beforeData: beforeData ?? null,
    afterData: dbCard,
  });
  return card;
}

export async function insertContentCard(card: ContentCardEntity) {
  const dbCard = toDbCard(card);
  const { error } = await db.from(tableNames.contentCards).insert(dbCard);
  if (error) throw error;
  await appendChangeLog({
    entityType: "content_card",
    entityId: card.id,
    action: "create",
    beforeData: null,
    afterData: dbCard,
  });
  return card;
}

export async function deleteContentCard(id: string) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.contentCards)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (beforeError) throw beforeError;

  const { error } = await db.from(tableNames.contentCards).delete().eq("id", id);
  if (error) throw error;
  await appendChangeLog({
    entityType: "content_card",
    entityId: id,
    action: "delete",
    beforeData: beforeData ?? null,
    afterData: null,
  });
}

export async function loadChangeLogs(limit = 80) {
  const { data, error } = await db
    .from(tableNames.changeLogs)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map(mapDbChange);
}

/**
 * Форма рядка журналу змін. Явний тип потрібен, бо клієнт PostgREST повертає
 * динамічний JSON (`Record<string, unknown>`) — без цього кожне звернення до
 * logRow.entity_type / .action давало `unknown` і не компілювалось.
 */
type ChangeLogRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  before_data: unknown;
  after_data: unknown;
};

export async function rollbackChange(logId: string) {
  const { data: logRow, error: logError } = await db
    .from<ChangeLogRow>(tableNames.changeLogs)
    .select("*")
    .eq("id", logId)
    .maybeSingle();
  if (logError) throw logError;
  if (!logRow) return;

  const table = entityTableMap[logRow.entity_type];
  if (!table) return;

  if (logRow.action === "create") {
    const { error } = await db.from(table).delete().eq("id", logRow.entity_id);
    if (error) throw error;
  } else if (logRow.before_data) {
    const { error } = await db.from(table).upsert(logRow.before_data);
    if (error) throw error;
  }

  await appendChangeLog({
    entityType: logRow.entity_type,
    entityId: logRow.entity_id,
    action: "rollback",
    beforeData: logRow.after_data ?? null,
    afterData: logRow.before_data ?? null,
  });
}

export async function insertRegion(region: Region) {
  const dbRegion = { id: region.id, name: region.name, slug: region.slug };
  const { error } = await db.from(tableNames.regions).insert(dbRegion);
  if (error) throw error;
  await appendChangeLog({
    entityType: "region",
    entityId: region.id,
    action: "create",
    beforeData: null,
    afterData: dbRegion,
  });
  return region;
}

export async function insertDistrict(district: District) {
  const dbDistrict = {
    id: district.id,
    region_id: district.regionId,
    name: district.name,
    slug: district.slug,
    subtitle: district.subtitle ?? null,
    description: district.description ?? null,
    detailed_info: district.detailedInfo ?? null,
    image_url: district.imageUrl ?? null,
    video_url: district.videoUrl ?? null,
    reel_url: district.reelUrl ?? null,
    name_en: district.nameEn ?? null,
    subtitle_en: district.subtitleEn ?? null,
    description_en: district.descriptionEn ?? null,
    ...optionalCol("detailed_info_en", district.detailedInfoEn),
  };
  const { error } = await db.from(tableNames.districts).upsert(dbDistrict);
  if (error) throw error;
  await appendChangeLog({
    entityType: "district",
    entityId: district.id,
    action: "create",
    beforeData: null,
    afterData: dbDistrict,
  });
  return district;
}

export async function upsertDistrict(district: District) {
  const { data: beforeData } = await db.from(tableNames.districts).select("*").eq("id", district.id).maybeSingle();
  const dbDistrict = {
    id: district.id,
    region_id: district.regionId,
    name: district.name,
    slug: district.slug,
    subtitle: district.subtitle ?? null,
    description: district.description ?? null,
    detailed_info: district.detailedInfo ?? null,
    image_url: district.imageUrl ?? null,
    video_url: district.videoUrl ?? null,
    reel_url: district.reelUrl ?? null,
    name_en: district.nameEn ?? null,
    subtitle_en: district.subtitleEn ?? null,
    description_en: district.descriptionEn ?? null,
    ...optionalCol("detailed_info_en", district.detailedInfoEn),
    sort_order: district.sortOrder ?? 0,
    audio_url: district.audioUrl ?? null,
    audio_url_en: district.audioUrlEn ?? null,
  };
  const { error } = await db.from(tableNames.districts).upsert(dbDistrict);
  if (error) throw error;
  await appendChangeLog({
    entityType: "district",
    entityId: district.id,
    action: beforeData ? "update" : "create",
    beforeData: beforeData ?? null,
    afterData: dbDistrict,
  });
  return district;
}

export async function updateDistrictSortOrders(orders: { id: string; sortOrder: number }[]) {
  await Promise.all(
    orders.map(({ id, sortOrder }) =>
      db.from(tableNames.districts).update({ sort_order: sortOrder }).eq("id", id)
    )
  );
}

export async function updateCitySortOrders(orders: { id: string; sortOrder: number }[]) {
  await Promise.all(
    orders.map(({ id, sortOrder }) =>
      db.from(tableNames.cities).update({ sort_order: sortOrder }).eq("id", id)
    )
  );
}

export async function insertCity(city: City) {
  const dbCity = {
    id: city.id,
    district_id: city.districtId,
    name: city.name,
    slug: city.slug,
    subtitle: city.subtitle ?? null,
    description: city.description ?? null,
    detailed_info: city.detailedInfo ?? null,
    settlement_type: city.settlementType ?? null,
    image_url: city.imageUrl ?? null,
    video_url: city.videoUrl ?? null,
    reel_url: city.reelUrl ?? null,
    weather_city_name: city.weatherCityName ?? null,
    name_en: city.nameEn ?? null,
    subtitle_en: city.subtitleEn ?? null,
    description_en: city.descriptionEn ?? null,
    ...optionalCol("detailed_info_en", city.detailedInfoEn),
  };
  const { error } = await db.from(tableNames.cities).upsert(dbCity);
  if (error) throw error;
  await appendChangeLog({
    entityType: "city",
    entityId: city.id,
    action: "create",
    beforeData: null,
    afterData: dbCity,
  });
  return city;
}

export async function upsertCity(city: City) {
  const { data: beforeData } = await db.from(tableNames.cities).select("*").eq("id", city.id).maybeSingle();
  const dbCity = {
    id: city.id,
    district_id: city.districtId,
    name: city.name,
    slug: city.slug,
    subtitle: city.subtitle ?? null,
    description: city.description ?? null,
    detailed_info: city.detailedInfo ?? null,
    settlement_type: city.settlementType ?? null,
    image_url: city.imageUrl ?? null,
    video_url: city.videoUrl ?? null,
    reel_url: city.reelUrl ?? null,
    weather_city_name: city.weatherCityName ?? null,
    name_en: city.nameEn ?? null,
    subtitle_en: city.subtitleEn ?? null,
    description_en: city.descriptionEn ?? null,
    ...optionalCol("detailed_info_en", city.detailedInfoEn),
    audio_url: city.audioUrl ?? null,
    audio_url_en: city.audioUrlEn ?? null,
  };
  const { error } = await db.from(tableNames.cities).upsert(dbCity);
  if (error) throw error;
  await appendChangeLog({
    entityType: "city",
    entityId: city.id,
    action: beforeData ? "update" : "create",
    beforeData: beforeData ?? null,
    afterData: dbCity,
  });
  return city;
}

export async function deleteRegion(id: string) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.regions)
    .select("*")
    .eq("id", id)
    .single();
  if (beforeError) throw beforeError;
  const { error } = await db.from(tableNames.regions).delete().eq("id", id);
  if (error) throw error;
  await appendChangeLog({
    entityType: "region",
    entityId: id,
    action: "delete",
    beforeData: beforeData ?? null,
    afterData: null,
  });
}

export async function deleteDistrict(id: string) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.districts)
    .select("*")
    .eq("id", id)
    .single();
  if (beforeError) throw beforeError;
  const { error } = await db.from(tableNames.districts).delete().eq("id", id);
  if (error) throw error;
  await appendChangeLog({
    entityType: "district",
    entityId: id,
    action: "delete",
    beforeData: beforeData ?? null,
    afterData: null,
  });
}

export async function deleteCity(id: string) {
  const { data: beforeData, error: beforeError } = await db
    .from(tableNames.cities)
    .select("*")
    .eq("id", id)
    .single();
  if (beforeError) throw beforeError;
  const { error } = await db.from(tableNames.cities).delete().eq("id", id);
  if (error) throw error;
  await appendChangeLog({
    entityType: "city",
    entityId: id,
    action: "delete",
    beforeData: beforeData ?? null,
    afterData: null,
  });
}
