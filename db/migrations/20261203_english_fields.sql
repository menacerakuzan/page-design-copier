-- Migration: англійські поля, яких бракувало для повної англомовної версії.
--   districts.detailed_info_en, cities.detailed_info_en — детальний опис району/міста;
--   tourism_objects.repertoire_en — репертуар подій (той самий формат рядків
--   «01.10 – Назва – 18:00», назви вистав англійською).
-- Нові колонки успадковують гранти таблиць (anon — лише читання, authenticated — запис).
-- Застосовувати власником БД:  psql -U postgres -d tourism -f db/migrations/20261203_english_fields.sql

ALTER TABLE public.districts ADD COLUMN IF NOT EXISTS detailed_info_en text;
ALTER TABLE public.cities ADD COLUMN IF NOT EXISTS detailed_info_en text;
ALTER TABLE public.tourism_objects ADD COLUMN IF NOT EXISTS repertoire_en text;

-- PostgREST має побачити нові колонки без перезапуску.
NOTIFY pgrst, 'reload schema';
