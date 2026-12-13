import { formatCurrency } from "../../utils/calculations";
import { situacaoDoLimite } from "../../utils/limites";

interface AvisoLimiteProps {
  /** Pessoas do lançamento e quanto cada uma pega por mês com ele. */
  partes: { pessoa: string; valor: number }[];
  limites: Record<string, number>;
  /** O que cada pessoa já pegou no mês, sem este lançamento. */
  pegouNoMes: Record<string, number>;
}

/**
 * Avisa quando o lançamento leva alguém para perto ou além do limite do mês.
 * Só avisa: o lançamento entra do mesmo jeito.
 */
export function AvisoLimite({ partes, limites, pegouNoMes }: AvisoLimiteProps) {
  const linhas = partes
    .map(({ pessoa, valor }) => ({ pessoa, s: situacaoDoLimite(limites[pessoa], pegouNoMes[pessoa] || 0, valor) }))
    .filter((l) => l.s && (l.s.passou || l.s.perto));
  if (linhas.length === 0) return null;

  return (
    <div role="status" className="space-y-1">
      {linhas.map(({ pessoa, s }) =>
        s!.passou ? (
          <p key={pessoa} className="text-xs text-accent-ink">
            Com este lançamento, {pessoa} passa do limite do mês:{" "}
            <span className="valor">{formatCurrency(s!.usado)}</span> de{" "}
            <span className="valor">{formatCurrency(s!.limite)}</span>. Ele entra normalmente.
          </p>
        ) : (
          <p key={pessoa} className="text-xs text-fg-2">
            {pessoa} fica com <span className="valor">{formatCurrency(s!.restante)}</span> livres do limite do mês.
          </p>
        ),
      )}
    </div>
  );
}
