-- ==============================================================================
-- Ubicación de las noticias para el globo (rediseño de Noticias).
-- Ejecutar UNA vez en Supabase → SQL Editor, ANTES de importar el flujo de
-- noticias actualizado en n8n (ese flujo ya envía pais, lat y lng).
-- No borra ni cambia datos; se puede ejecutar más de una vez.
-- ==============================================================================
alter table public.alertas add column if not exists pais text;
alter table public.alertas add column if not exists lat double precision check (lat between -90 and 90);
alter table public.alertas add column if not exists lng double precision check (lng between -180 and 180);
