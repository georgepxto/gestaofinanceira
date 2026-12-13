-- ═══════════════════════════════════════════════════════════════════════════
-- Limite só de um mês, por pessoa
--
-- Além do limite de todo mês (limite_mensal), a pessoa pode ter um limite que
-- vale só num mês: {"2026-12": 800}. Naquele mês ele vale no lugar do de todo
-- mês. Passar do limite só gera aviso. Sem esta coluna, o app funciona igual,
-- só não guarda o limite do mês.
--
-- Rode no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE pessoas ADD COLUMN IF NOT EXISTS limites_por_mes JSONB NOT NULL DEFAULT '{}'::jsonb;
