-- ═══════════════════════════════════════════════════════════════════════════
-- Limite mensal por pessoa
--
-- Quanto cada pessoa pode pegar por mês (empréstimos e divisões). Passar do
-- limite só gera um aviso: o app continua lançando normalmente. NULL = sem
-- limite. Sem esta coluna, o app funciona igual, só não guarda o limite.
--
-- Rode no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE pessoas ADD COLUMN IF NOT EXISTS limite_mensal NUMERIC(12,2);
