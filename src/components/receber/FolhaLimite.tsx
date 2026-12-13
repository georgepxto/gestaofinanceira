import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAppContext } from "../../context";
import { formatCurrency, formatCurrencyValue, parseCurrency } from "../../utils/calculations";
import { FormSheet, Campo } from "../ui/FormSheet";
import { MoneyInput } from "../ui/MoneyInput";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Button } from "../ui/Button";

export type EscopoLimite = "fixo" | "mes";

interface FolhaLimiteProps {
  /** A pessoa do limite; null fecha a folha. */
  pessoa: string | null;
  onFechar: () => void;
  /**
   * Por onde a folha abre: Pessoas abre em "todo mês", Mês a mês em "só neste
   * mês". Se a pessoa já tem limite só do mês na tela, abre nele.
   */
  escopoInicial?: EscopoLimite;
}

/**
 * Limite da pessoa, de dois jeitos: o de todo mês, e o só do mês na tela, que
 * vale no lugar do de todo mês naquele mês. Passar do limite só avisa.
 */
export function FolhaLimite({ pessoa, onFechar, escopoInicial = "fixo" }: FolhaLimiteProps) {
  const { limitesFixos, limitesMes, mesVisualizacao, definirLimite } = useAppContext();
  const mes = format(mesVisualizacao, "yyyy-MM");
  const nomeMes = format(mesVisualizacao, "MMMM", { locale: ptBR });

  const [escopo, setEscopo] = useState<EscopoLimite>(escopoInicial);
  const [valor, setValor] = useState("");
  const [salvando, setSalvando] = useState(false);

  const fixo = pessoa ? limitesFixos[pessoa] : undefined;
  const doMes = pessoa ? limitesMes[pessoa]?.[mes] : undefined;
  const atual = escopo === "mes" ? doMes : fixo;

  const preencher = (e: EscopoLimite) => {
    const v = e === "mes" ? doMes : fixo;
    setValor(v ? formatCurrencyValue(v) : "");
  };

  // Na abertura: o escopo pedido, ou o do mês se a pessoa já tem um nele.
  useEffect(() => {
    if (!pessoa) return;
    const e = doMes ? "mes" : escopoInicial;
    setEscopo(e);
    preencher(e);
    // Só ao abrir para uma pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pessoa]);

  const trocarEscopo = (e: EscopoLimite) => {
    setEscopo(e);
    preencher(e);
  };

  const salvar = async (limite: number | null) => {
    if (!pessoa) return;
    setSalvando(true);
    const ok = await definirLimite(pessoa, limite, escopo === "mes" ? mes : undefined);
    setSalvando(false);
    if (ok) onFechar();
  };

  const dica =
    escopo === "mes"
      ? fixo
        ? `Vale só em ${nomeMes}, no lugar do limite de todo mês (${formatCurrency(fixo)}).`
        : `Vale só em ${nomeMes}. Nos outros meses, ${pessoa} fica sem limite.`
      : doMes
        ? `Vale em todo mês. Em ${nomeMes}, o limite só deste mês (${formatCurrency(doMes)}) continua valendo no lugar dele.`
        : "Vale em todo mês, até você mudar.";

  return (
    <FormSheet
      aberto={!!pessoa}
      titulo={fixo || doMes ? "Alterar limite" : "Definir limite"}
      aviso={pessoa ? `Quanto ${pessoa} pode pegar no mês. Passando disso, só aparece um aviso.` : undefined}
      onFechar={onFechar}
      onEnviar={() => salvar(parseCurrency(valor))}
      rotuloEnviar="Salvar limite"
      enviando={salvando}
      podeEnviar={parseCurrency(valor) > 0}
      valor={
        <MoneyInput
          tamanho="heroi"
          value={valor}
          onChange={setValor}
          aria-label={escopo === "mes" ? `Limite só em ${nomeMes}` : "Limite de todo mês"}
          data-autofocus
        />
      }
      acaoRodape={
        atual ? (
          <Button variante="fantasma" onClick={() => salvar(null)} disabled={salvando}>
            {escopo === "mes" ? `Tirar o de ${nomeMes}` : "Tirar limite"}
          </Button>
        ) : undefined
      }
    >
      <Campo rotulo="Vale para" dica={dica}>
        <SegmentedControl
          rotulo="Vale para"
          cheio
          segmentos={[
            { chave: "fixo", rotulo: "Todo mês", ativo: escopo === "fixo", onClick: () => trocarEscopo("fixo") },
            {
              chave: "mes",
              rotulo: `Só em ${nomeMes}`,
              ativo: escopo === "mes",
              onClick: () => trocarEscopo("mes"),
            },
          ]}
        />
      </Campo>
    </FormSheet>
  );
}
