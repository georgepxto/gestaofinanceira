import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { format } from "date-fns";
import {
  supabase,
  isSupabaseConfigured,
  pessoasFunctions,
} from "../lib/supabase";
import { toast } from "../components/ui/Toaster";
import { lerLimitesPorMes, limitesDoMes, type LimitesPorMes } from "../utils/limites";

interface UsePessoasProps {
  user: { id: string } | null;
  /** O mês na tela: o limite só de um mês vale no lugar do de todo mês. */
  mesVisualizacao: Date;
}

export function usePessoas({ user, mesVisualizacao }: UsePessoasProps) {
  const [pessoas, setPessoas] = useState<string[]>([]);
  // Limite mensal de cada pessoa, pelo nome. Sem entrada = sem limite.
  const [limitesFixos, setLimites] = useState<Record<string, number>>({});
  // Limite só de um mês, pessoa → "yyyy-MM" → valor. Vale no lugar do de todo mês.
  const [limitesMes, setLimitesMes] = useState<LimitesPorMes>({});
  const limitesMesRef = useRef(limitesMes);
  limitesMesRef.current = limitesMes;
  const mesChave = format(mesVisualizacao, "yyyy-MM");
  // O que vale no mês da tela: é o que telas e formulários leem.
  const limites = useMemo(() => limitesDoMes(limitesFixos, limitesMes, mesChave), [limitesFixos, limitesMes, mesChave]);
  const [pessoasLoaded, setPessoasLoaded] = useState<boolean>(false);
  const [novaPessoa, setNovaPessoa] = useState<string>("");
  const [showAddPessoa, setShowAddPessoa] = useState<boolean>(false);

  // Carregar pessoas do Supabase (ou localStorage como fallback)
  const fetchPessoas = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      // Fallback para localStorage em modo demo
      const saved = localStorage.getItem("pessoas");
      const data = saved ? JSON.parse(saved) : [];
      setPessoas(data);
      const savedLimites = localStorage.getItem("pessoas_limites");
      setLimites(savedLimites ? JSON.parse(savedLimites) : {});
      const savedLimitesMes = localStorage.getItem("pessoas_limites_mes");
      setLimitesMes(savedLimitesMes ? JSON.parse(savedLimitesMes) : {});
      setPessoasLoaded(true);
      return;
    }

    try {
      const data = await pessoasFunctions.getAll();
      setPessoas(data.map((p) => p.nome));
      const lim: Record<string, number> = {};
      const limMes: LimitesPorMes = {};
      for (const p of data) {
        const v = Number(p.limite_mensal);
        if (p.limite_mensal != null && v > 0) lim[p.nome] = v;
        const meses = lerLimitesPorMes(p.limites_por_mes);
        if (Object.keys(meses).length > 0) limMes[p.nome] = meses;
      }
      setLimites(lim);
      setLimitesMes(limMes);
    } catch (err) {
      console.error("Erro ao carregar pessoas:", err);
      setPessoas([]);
    }
    setPessoasLoaded(true);
  }, []);

  // Carregar pessoas quando usuário logar
  useEffect(() => {
    if (user) {
      fetchPessoas();
    }
  }, [user, fetchPessoas]);

  // Modo demonstração (sem banco): a lista mora no navegador.
  useEffect(() => {
    // Vazia também: senão excluir a última pessoa a deixava guardada.
    if (!isSupabaseConfigured && pessoasLoaded) {
      localStorage.setItem("pessoas", JSON.stringify(pessoas));
      localStorage.setItem("pessoas_limites", JSON.stringify(limitesFixos));
      localStorage.setItem("pessoas_limites_mes", JSON.stringify(limitesMes));
    }
  }, [pessoas, limitesFixos, limitesMes, pessoasLoaded]);

  /**
   * Define o limite da pessoa (null ou 0 tira). Sem `mes`, é o de todo mês;
   * com `mes` ("yyyy-MM"), vale só naquele mês, no lugar do de todo mês.
   * Passar do limite só avisa: os lançamentos continuam entrando normalmente.
   */
  const definirLimite = async (nome: string, limite: number | null, mes?: string): Promise<boolean> => {
    const valor = limite && limite > 0 ? Math.round(limite * 100) / 100 : null;
    if (mes) {
      const meses = { ...(limitesMesRef.current[nome] || {}) };
      if (valor === null) delete meses[mes];
      else meses[mes] = valor;
      if (isSupabaseConfigured && supabase) {
        const ok = await pessoasFunctions.updateLimitesPorMes(nome, meses);
        if (!ok) {
          toast.error(`Não foi possível salvar o limite de ${nome} para o mês. Tente de novo.`);
          return false;
        }
      }
      setLimitesMes((prev) => {
        const novo = { ...prev };
        if (Object.keys(meses).length === 0) delete novo[nome];
        else novo[nome] = meses;
        return novo;
      });
      return true;
    }
    if (isSupabaseConfigured && supabase) {
      const ok = await pessoasFunctions.updateLimite(nome, valor);
      if (!ok) {
        toast.error(`Não foi possível salvar o limite de ${nome}. Tente de novo.`);
        return false;
      }
    }
    setLimites((prev) => {
      const novo = { ...prev };
      if (valor === null) delete novo[nome];
      else novo[nome] = valor;
      return novo;
    });
    return true;
  };

  // Adicionar nova pessoa
  const handleAddPessoa = async (
    onSuccess?: (nome: string) => void | Promise<void>
  ) => {
    const nome = novaPessoa.trim();
    if (nome && !pessoas.includes(nome)) {
      if (isSupabaseConfigured && supabase) {
        let novoId = "";
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          novoId = crypto.randomUUID();
        } else {
          novoId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
          });
        }
        const sucesso = await pessoasFunctions.create({ id: novoId, nome });
        if (!sucesso) {
          toast.error(`Não foi possível salvar ${nome}. Confira se o nome já existe e tente de novo.`);
          return; // Aborta e não adiciona na interface se der erro
        }
      }
      setPessoas((prev) => [...prev, nome]);
      setNovaPessoa("");
      setShowAddPessoa(false);
      await onSuccess?.(nome);
      toast.success(`A pessoa ${nome} foi adicionada com sucesso!`);
    }
  };

  /**
   * Cadastra uma pessoa pelo nome, sem passar pela tela de Por pessoa (o
   * formulário de gasto dividido usa). Devolve o nome salvo ou um erro.
   */
  const adicionarPessoa = async (nomeBruto: string): Promise<{ nome?: string; erro?: string }> => {
    const nome = nomeBruto.trim().replace(/\s+/g, " ");
    if (!nome) return { erro: "Digite um nome." };
    const existente = pessoas.find((p) => p.toLocaleLowerCase("pt-BR") === nome.toLocaleLowerCase("pt-BR"));
    if (existente) return { nome: existente };
    if (isSupabaseConfigured && supabase) {
      const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`;
      const ok = await pessoasFunctions.create({ id, nome });
      if (!ok) return { erro: `Não foi possível salvar ${nome}.` };
    }
    setPessoas((prev) => [...prev, nome]);
    return { nome };
  };

  // Remover pessoa
  const handleRemovePessoa = async (nome: string) => {
    if (isSupabaseConfigured && supabase) {
      // Buscar ID da pessoa e deletar
      const pessoasData = await pessoasFunctions.getAll();
      const pessoaToDelete = pessoasData.find((p) => p.nome === nome);
      if (pessoaToDelete && !(await pessoasFunctions.delete(pessoaToDelete.id))) {
        toast.error(`Não foi possível remover ${nome}. Tente de novo.`);
        return;
      }
    }
    setPessoas((prev) => prev.filter((p) => p !== nome));
    setLimites((prev) => {
      if (!(nome in prev)) return prev;
      const novo = { ...prev };
      delete novo[nome];
      return novo;
    });
    setLimitesMes((prev) => {
      if (!(nome in prev)) return prev;
      const novo = { ...prev };
      delete novo[nome];
      return novo;
    });
  };

  return {
    pessoas,
    setPessoas,
    pessoasLoaded,
    limites,
    limitesFixos,
    limitesMes,
    definirLimite,
    novaPessoa,
    setNovaPessoa,
    showAddPessoa,
    setShowAddPessoa,
    fetchPessoas,
    handleAddPessoa,
    adicionarPessoa,
    handleRemovePessoa,
  };
}
