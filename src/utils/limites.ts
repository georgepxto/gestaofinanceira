// Limite mensal por pessoa: quanto ela pode pegar no mês (empréstimos e a
// parte dela nas divisões). Passar do limite só gera aviso — o lançamento entra
// normalmente.

const centavos = (v: number) => Math.round(v * 100) / 100;

export interface SituacaoLimite {
  limite: number;
  /** O que a pessoa já pegou no mês (mais o lançamento em curso, se houver). */
  usado: number;
  /** Quanto ainda cabe; negativo quando passou. */
  restante: number;
  /** Passou do limite. */
  passou: boolean;
  /** Chegou a 80% ou mais, sem passar. */
  perto: boolean;
}

/** null quando a pessoa não tem limite. */
export function situacaoDoLimite(limite: number | undefined, usado: number, acrescimo = 0): SituacaoLimite | null {
  if (!limite || limite <= 0) return null;
  const total = centavos(usado + acrescimo);
  const restante = centavos(limite - total);
  return {
    limite,
    usado: total,
    restante,
    passou: total > limite + 0.009,
    perto: total <= limite + 0.009 && total >= limite * 0.8,
  };
}

/**
 * O que cada pessoa pegou no mês, pelas parcelas do mês. `ignorar` tira um
 * lançamento da conta (o que está sendo editado, que o formulário soma de novo).
 */
export function pegouNoMesPorPessoa(
  parcelas: { gasto: { id: string; pessoa: string; origem_id?: string | null }; valor_parcela: number }[],
  ignorar?: (gasto: { id: string; origem_id?: string | null }) => boolean,
): Record<string, number> {
  const total: Record<string, number> = {};
  for (const p of parcelas) {
    if (ignorar?.(p.gasto)) continue;
    total[p.gasto.pessoa] = centavos((total[p.gasto.pessoa] || 0) + p.valor_parcela);
  }
  return total;
}

/** Limites só de um mês: pessoa → "yyyy-MM" → valor. */
export type LimitesPorMes = Record<string, Record<string, number>>;

/**
 * O limite que vale para a pessoa no mês: o daquele mês, se tiver, senão o de
 * todo mês. undefined = sem limite.
 */
export function limiteNoMes(
  fixos: Record<string, number>,
  porMes: LimitesPorMes,
  pessoa: string,
  mes: string,
): number | undefined {
  return porMes[pessoa]?.[mes] ?? fixos[pessoa];
}

/** O limite de cada pessoa no mês, juntando o de todo mês com o só daquele mês. */
export function limitesDoMes(fixos: Record<string, number>, porMes: LimitesPorMes, mes: string): Record<string, number> {
  const total: Record<string, number> = { ...fixos };
  for (const [pessoa, meses] of Object.entries(porMes)) {
    const v = meses[mes];
    if (v != null && v > 0) total[pessoa] = v;
  }
  return total;
}

/** Lê a coluna limites_por_mes (jsonb): só meses "yyyy-MM" com valor positivo. */
export function lerLimitesPorMes(bruto: unknown): Record<string, number> {
  const meses: Record<string, number> = {};
  if (!bruto || typeof bruto !== "object") return meses;
  for (const [mes, v] of Object.entries(bruto as Record<string, unknown>)) {
    const n = Number(v);
    if (/^\d{4}-\d{2}$/.test(mes) && n > 0) meses[mes] = n;
  }
  return meses;
}
