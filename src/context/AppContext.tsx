import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { addMonths, subMonths } from "date-fns";
import {
  useAuth,
  useModals,
  usePessoas,
  useObservacoes,
  usePagamentosParciais,
  useGastos,
  useSaldosDevedores,
  useMeusGastos,
  useCartoes,
  carregarCategorias,
  limparCategorias,
} from "../hooks";
import { useFeatureFlags } from "../hooks/useFeatureFlags";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { MeuGasto, MeuGastoForm, Gasto, GastoForm, SaldoDevedor, SaldoDevedorForm, ParcelaAtiva, ResumoMensal, CartaoCredito } from "../types";
import type { PagamentoParcial } from "../types/extended";
import type { UserFeatures } from "../types/admin";

// Define the context type
interface AppContextType {
  // Auth
  user: SupabaseUser | null;
  authLoading: boolean;
  handleLogin: (email: string, password: string) => Promise<{ error: string | undefined }>;
  handleSignUp: (email: string, password: string, nome: string) => Promise<{ error: string | undefined }>;
  handleLogout: () => Promise<void>;

  // Admin & Feature Flags
  isAdmin: boolean;
  isActive: boolean;
  features: UserFeatures;
  featuresLoading: boolean;

  // Navigation
  mesVisualizacao: Date;
  navegarMes: (direcao: "anterior" | "proximo") => void;
  irParaHoje: () => void;

  // Modals
  modalFeedback: { show: boolean; titulo: string; mensagem: string; tipo: "sucesso" | "info" };
  setModalFeedback: (modal: { show: boolean; titulo: string; mensagem: string; tipo: "sucesso" | "info" }) => void;
  modalConfirm: { show: boolean; titulo: string; mensagem: string; onConfirm: () => void };
  setModalConfirm: (modal: { show: boolean; titulo: string; mensagem: string; onConfirm: () => void; confirmLabel?: string; confirmColor?: "red" | "emerald" | "amber" }) => void;

  // Pessoas
  pessoas: string[];
  novaPessoa: string;
  setNovaPessoa: (nome: string) => void;
  showAddPessoa: boolean;
  setShowAddPessoa: (show: boolean) => void;
  fetchPessoas: () => Promise<void>;
  handleAddPessoa: (onSuccess?: (nome: string) => void | Promise<void>) => Promise<void>;
  adicionarPessoa: (nome: string) => Promise<{ nome?: string; erro?: string }>;
  handleRemovePessoa: (nome: string) => Promise<void>;
  /** Limite de cada pessoa no mês da tela (o só do mês ou o de todo mês). Passar dele só avisa. */
  limites: Record<string, number>;
  /** O limite de todo mês de cada pessoa. */
  limitesFixos: Record<string, number>;
  /** Limites só de um mês: pessoa → "yyyy-MM" → valor. */
  limitesMes: Record<string, Record<string, number>>;
  /** Sem `mes`, o de todo mês; com `mes` ("yyyy-MM"), só daquele mês. null tira. */
  definirLimite: (nome: string, limite: number | null, mes?: string) => Promise<boolean>;

  // Observações
  observacoesMes: Record<string, string>;
  showObsModal: string | null;
  setShowObsModal: (pessoa: string | null) => void;
  obsTexto: string;
  setObsTexto: (texto: string) => void;
  savingObs: boolean;
  getObsKey: (pessoa: string) => string;
  getMesAtual: () => string;
  handleSalvarObs: (pessoa: string) => Promise<void>;
  handleAbrirObs: (pessoa: string) => void;

  // Gastos
  parcelasAtivas: ParcelaAtiva[];
  resumoMensal: ResumoMensal[];
  /** O mês inteiro, sem os filtros de Do mês (Pessoas e pagamentos). */
  parcelasDoMes: ParcelaAtiva[];
  resumoDoMes: ResumoMensal[];
  totalMes: number;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
  editandoGasto: Gasto | null;
  loading: boolean;
  savingGastos: boolean;
  errorGastos: string | null;
  setErrorGastos: (error: string | null) => void;
  filtroPessoaGasto: string;
  setFiltroPessoaGasto: (pessoa: string) => void;
  filtroTipoGasto: string;
  setFiltroTipoGasto: (tipo: string) => void;
  filtroDiaGasto: string;
  setFiltroDiaGasto: (dia: string) => void;
  formData: GastoForm;
  setFormData: (data: GastoForm) => void;
  handleSubmit: (e: React.FormEvent) => Promise<void>;
  handleEditGasto: (gasto: Gasto) => void;
  handleDelete: (id: string) => Promise<void>;
  resetFormGasto: () => void;

  // Pagamentos Parciais
  showPagamentoParcial: string | null;
  setShowPagamentoParcial: (pessoa: string | null) => void;
  valorPagamentoParcial: string;
  setValorPagamentoParcial: (valor: string) => void;
  savingPagParcial: boolean;
  getPagamentosParciais: (pessoa: string) => PagamentoParcial[];
  getTotalPagoParcial: (pessoa: string) => number;
  handleAddPagamentoParcial: (pessoa: string, contaId?: string, valorDireto?: number, silencioso?: boolean) => Promise<boolean>;
  handleDesfazerPagamentoParcial: (pessoa: string) => void;

  // Saldos Devedores
  saldosDevedores: SaldoDevedor[];
  showFormDivida: boolean;
  setShowFormDivida: (show: boolean) => void;
  showPagamento: string | null;
  setShowPagamento: (id: string | null) => void;
  valorPagamento: string;
  setValorPagamento: (valor: string) => void;
  obsPagamento: string;
  setObsPagamento: (obs: string) => void;
  showFecharMes: string | null;
  setShowFecharMes: (pessoa: string | null) => void;
  valorPagoFecharMes: string;
  setValorPagoFecharMes: (valor: string) => void;
  savingDividas: boolean;
  errorDividas: string | null;
  setErrorDividas: (error: string | null) => void;
  filtroPessoaDivida: string;
  setFiltroPessoaDivida: (pessoa: string) => void;
  filtroStatusDivida: "pendentes" | "pagos";
  setFiltroStatusDivida: (status: "pendentes" | "pagos") => void;
  formDivida: SaldoDevedorForm;
  setFormDivida: (data: SaldoDevedorForm) => void;
  dividasFiltradas: SaldoDevedor[];
  totalPendentes: number;
  totalPagos: number;
  totalDividasPendentes: number;
  totalDividasQuitadas: number;
  pessoasComDividas: string[];
  handleAddDivida: () => Promise<void>;
  handlePagamento: (dividaId: string, contaId?: string, valorDireto?: number, silencioso?: boolean) => Promise<boolean>;
  handleDesfazerPagamento: (dividaId: string, pagamentoId: string, valor: number) => void;
  handleDeleteDivida: (id: string) => void;
  handleFecharMes: (pessoa: string, contaId?: string) => Promise<void>;
  isMesFechado: (pessoa: string) => boolean;
  getMesFechado: (pessoa: string) => { saldoDevedorId?: string; valorPago: number; valorDevedor: number } | null;
  handleDesfazerFechamento: (pessoa: string) => Promise<void>;

  // Meus Gastos
  showFormMeuGasto: boolean;
  setShowFormMeuGasto: (show: boolean) => void;
  editandoMeuGasto: MeuGasto | null;
  savingMeusGastos: boolean;
  errorMeusGastos: string | null;
  filtroCategoriaMeuGasto: string;
  setFiltroCategoriaMeuGasto: (categoria: string) => void;
  filtroDiaMeuGasto: string;
  setFiltroDiaMeuGasto: (dia: string) => void;
  formMeuGasto: MeuGastoForm;
  setFormMeuGasto: (data: MeuGastoForm) => void;
  meusGastosDoMes: MeuGasto[];
  gastosFixos: MeuGasto[];
  totalMeusGastosCredito: number;
  totalMeusGastosDebito: number;
  totalMeusGastosPagos: number;
  totalGastosFixos: number;
  handleEditMeuGasto: (gasto: MeuGasto) => void;
  handleSaveMeuGasto: () => Promise<void>;
  handleTogglePagoMeuGasto: (id: string) => Promise<void>;
  handleDeleteMeuGasto: (id: string) => void;
  handleToggleGastoFixo: (id: string) => Promise<void>;
  handleReativarGastoFixo: (id: string, mesRef: Date) => Promise<void>;
  handleSuspenderMultiplosMeses: (id: string, meses: string[], mesRef: Date) => Promise<void>;
  handlePagarTodosCredito: () => Promise<void>;
  resetFormMeuGasto: () => void;
  cartoes: CartaoCredito[];

  // Combined
  saving: boolean;
  error: string | null;
}

type Campo = keyof AppContextType;

/** O valor mais recente do provider, quem está ouvindo e as ações já embrulhadas. */
interface Loja {
  atual: AppContextType;
  ouvintes: Set<() => void>;
  acoes: Partial<Record<Campo, unknown>>;
}

const AppContext = createContext<Loja | undefined>(undefined);

/** Ação: algo que só se chama em resposta a um evento, nunca durante o render. */
const ehAcao = (campo: string, valor: unknown) =>
  typeof valor === "function" && /^(handle|set|reset)[A-Z]|^(navegarMes|irParaHoje|adicionarPessoa|definirLimite)$/.test(campo);

function lerCampo(loja: Loja, campo: Campo): unknown {
  const valor = loja.atual[campo];
  if (!ehAcao(campo, valor)) return valor;
  // Mesma função para sempre; por dentro, a versão do último render.
  return (loja.acoes[campo] ??= (...args: unknown[]) =>
    (loja.atual[campo] as (...a: unknown[]) => unknown)(...args));
}

export function AppProvider({ children }: { children: ReactNode }) {
  // Navigation state
  const [mesVisualizacao, setMesVisualizacao] = useState<Date>(new Date());

  const navegarMes = (direcao: "anterior" | "proximo") => {
    setMesVisualizacao((prev) =>
      direcao === "anterior" ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const irParaHoje = () => {
    setMesVisualizacao(new Date());
  };

  // Hooks
  const { user, authLoading, handleLogin, handleSignUp, handleLogout } = useAuth();

  const { isAdmin, isActive, features, loading: featuresLoading } = useFeatureFlags({ userId: user?.id });

  // As categorias personalizadas vivem num store de módulo (useCategorias) —
  // formulários, metas e configurações assinam direto, sem prop drilling. Aqui
  // só amarramos o ciclo de vida ao login: carrega ao entrar, limpa ao sair
  // para a lista de um usuário não aparecer na sessão do próximo.
  useEffect(() => {
    if (!user) {
      limparCategorias();
      return;
    }
    carregarCategorias();
  }, [user]);

  const { modalFeedback, setModalFeedback, modalConfirm, setModalConfirm } = useModals();

  const { cartoes, loading: cartoesLoading } = useCartoes({ user });

  const {
    pessoas,
    novaPessoa,
    setNovaPessoa,
    showAddPessoa,
    setShowAddPessoa,
    fetchPessoas,
    handleAddPessoa,
    adicionarPessoa,
    handleRemovePessoa,
    limites,
    limitesFixos,
    limitesMes,
    definirLimite,
  } = usePessoas({ user, mesVisualizacao });

  const {
    observacoesMes,
    showObsModal,
    setShowObsModal,
    obsTexto,
    setObsTexto,
    saving: savingObs,
    getObsKey,
    getMesAtual,
    handleSalvarObs,
    handleAbrirObs,
  } = useObservacoes({ mesVisualizacao, user });

  const {
    parcelasAtivas,
    resumoMensal,
    parcelasDoMes,
    resumoDoMes,
    totalMes,
    showForm,
    setShowForm,
    editandoGasto,
    loading,
    saving: savingGastos,
    error: errorGastos,
    setError: setErrorGastos,
    filtroPessoaGasto,
    setFiltroPessoaGasto,
    filtroTipoGasto,
    setFiltroTipoGasto,
    filtroDiaGasto,
    setFiltroDiaGasto,
    formData,
    setFormData,
    handleSubmit,
    handleEditGasto,
    handleDelete,
    resetForm: resetFormGasto,
    fetchGastos,
  } = useGastos({
    user,
    mesVisualizacao,
    setModalConfirm,
  });

  const {
    showPagamentoParcial,
    setShowPagamentoParcial,
    valorPagamentoParcial,
    setValorPagamentoParcial,
    saving: savingPagParcial,
    getPagamentosParciais,
    getTotalPagoParcial,
    handleAddPagamentoParcial,
    handleDesfazerPagamentoParcial,
    fetchPagamentosParciais,
  } = usePagamentosParciais({
    user,
    mesVisualizacao,
    getObsKey,
    setModalConfirm,
    setModalFeedback,
    resumoMensal: resumoDoMes,
    setError: setErrorGastos,
  });

  const {
    saldosDevedores,
    showFormDivida,
    setShowFormDivida,
    showPagamento,
    setShowPagamento,
    valorPagamento,
    setValorPagamento,
    obsPagamento,
    setObsPagamento,
    showFecharMes,
    setShowFecharMes,
    valorPagoFecharMes,
    setValorPagoFecharMes,
    saving: savingDividas,
    error: errorDividas,
    setError: setErrorDividas,
    filtroPessoaDivida,
    setFiltroPessoaDivida,
    filtroStatusDivida,
    setFiltroStatusDivida,
    formDivida,
    setFormDivida,
    dividasFiltradas,
    totalPendentes,
    totalPagos,
    totalDividasPendentes,
    totalDividasQuitadas,
    pessoasComDividas,
    handleAddDivida,
    handlePagamento,
    handleDesfazerPagamento,
    handleDeleteDivida,
    handleFecharMes,
    isMesFechado,
    getMesFechado,
    handleDesfazerFechamento,
  } = useSaldosDevedores({
    user,
    mesVisualizacao,
    resumoMensal: resumoDoMes,
    getTotalPagoParcial,
    getObsKey,
    getMesAtual,
    setPagamentosParciais: () => {},
    setModalConfirm,
    setModalFeedback,
    fetchPessoas,
    onRefreshAfterClose: async () => {
      await fetchGastos();
      await fetchPagamentosParciais();
    },
  });

  const {
    showFormMeuGasto,
    setShowFormMeuGasto,
    editandoMeuGasto,
    saving: savingMeusGastos,
    error: errorMeusGastos,
    filtroCategoriaMeuGasto,
    setFiltroCategoriaMeuGasto,
    filtroDiaMeuGasto,
    setFiltroDiaMeuGasto,
    formMeuGasto,
    setFormMeuGasto,
    meusGastosDoMes,
    gastosFixos,
    totalMeusGastosCredito,
    totalMeusGastosDebito,
    totalMeusGastosPagos,
    totalGastosFixos,
    handleEditMeuGasto,
    handleSaveMeuGasto,
    handleTogglePagoMeuGasto,
    handleDeleteMeuGasto,
    handleToggleGastoFixo,
    handleReativarGastoFixo,
    handleSuspenderMultiplosMeses,
    handlePagarTodosCredito,
    resetForm: resetFormMeuGasto,
  } = useMeusGastos({
    user,
    mesVisualizacao,
    setModalConfirm,
    setModalFeedback,
    cartoes,
    cartoesLoading,
    onRefreshGastos: fetchGastos,
  });

  // Combined states
  const saving = savingObs || savingGastos || savingPagParcial || savingDividas || savingMeusGastos;
  const error = errorGastos || errorDividas || errorMeusGastos;

  const value: AppContextType = {
    // Auth
    user,
    authLoading,
    handleLogin,
    handleSignUp,
    handleLogout,

    // Admin & Feature Flags
    isAdmin,
    isActive,
    features,
    featuresLoading,

    // Navigation
    mesVisualizacao,
    navegarMes,
    irParaHoje,

    // Modals
    modalFeedback,
    setModalFeedback,
    modalConfirm,
    setModalConfirm,

    // Pessoas
    pessoas,
    novaPessoa,
    setNovaPessoa,
    showAddPessoa,
    setShowAddPessoa,
    fetchPessoas,
    handleAddPessoa,
    adicionarPessoa,
    handleRemovePessoa,
    limites,
    limitesFixos,
    limitesMes,
    definirLimite,

    // Observações
    observacoesMes,
    showObsModal,
    setShowObsModal,
    obsTexto,
    setObsTexto,
    savingObs,
    getObsKey,
    getMesAtual,
    handleSalvarObs,
    handleAbrirObs,

    // Gastos
    parcelasAtivas,
    resumoMensal,
    parcelasDoMes,
    resumoDoMes,
    totalMes,
    showForm,
    setShowForm,
    editandoGasto,
    loading,
    savingGastos,
    errorGastos,
    setErrorGastos,
    filtroPessoaGasto,
    setFiltroPessoaGasto,
    filtroTipoGasto,
    setFiltroTipoGasto,
    filtroDiaGasto,
    setFiltroDiaGasto,
    formData,
    setFormData,
    handleSubmit,
    handleEditGasto,
    handleDelete,
    resetFormGasto,

    // Pagamentos Parciais
    showPagamentoParcial,
    setShowPagamentoParcial,
    valorPagamentoParcial,
    setValorPagamentoParcial,
    savingPagParcial,
    getPagamentosParciais,
    getTotalPagoParcial,
    handleAddPagamentoParcial,
    handleDesfazerPagamentoParcial,

    // Saldos Devedores
    saldosDevedores,
    showFormDivida,
    setShowFormDivida,
    showPagamento,
    setShowPagamento,
    valorPagamento,
    setValorPagamento,
    obsPagamento,
    setObsPagamento,
    showFecharMes,
    setShowFecharMes,
    valorPagoFecharMes,
    setValorPagoFecharMes,
    savingDividas,
    errorDividas,
    setErrorDividas,
    filtroPessoaDivida,
    setFiltroPessoaDivida,
    filtroStatusDivida,
    setFiltroStatusDivida,
    formDivida,
    setFormDivida,
    dividasFiltradas,
    totalPendentes,
    totalPagos,
    totalDividasPendentes,
    totalDividasQuitadas,
    pessoasComDividas,
    handleAddDivida,
    handlePagamento,
    handleDesfazerPagamento,
    handleDeleteDivida,
    handleFecharMes,
    isMesFechado,
    getMesFechado,
    handleDesfazerFechamento,

    // Meus Gastos
    showFormMeuGasto,
    setShowFormMeuGasto,
    editandoMeuGasto,
    savingMeusGastos,
    errorMeusGastos,
    filtroCategoriaMeuGasto,
    setFiltroCategoriaMeuGasto,
    filtroDiaMeuGasto,
    setFiltroDiaMeuGasto,
    formMeuGasto,
    setFormMeuGasto,
    meusGastosDoMes,
    gastosFixos,
    totalMeusGastosCredito,
    totalMeusGastosDebito,
    totalMeusGastosPagos,
    totalGastosFixos,
    handleEditMeuGasto,
    handleSaveMeuGasto,
    handleTogglePagoMeuGasto,
    handleDeleteMeuGasto,
    handleToggleGastoFixo,
    handleReativarGastoFixo,
    handleSuspenderMultiplosMeses,
    handlePagarTodosCredito,
    resetFormMeuGasto,
    cartoes,

    // Combined
    saving,
    error,
  };

  // A loja é sempre o mesmo objeto: o contexto do React nunca "muda", e quem
  // decide quem redesenha é a assinatura por campo de `useAppContext`.
  const lojaRef = useRef<Loja | null>(null);
  if (!lojaRef.current) lojaRef.current = { atual: value, ouvintes: new Set(), acoes: {} };
  lojaRef.current.atual = value;
  useLayoutEffect(() => {
    lojaRef.current?.ouvintes.forEach((avisar) => avisar());
  });

  return <AppContext.Provider value={lojaRef.current}>{children}</AppContext.Provider>;
}

/**
 * O estado do app, com assinatura por campo.
 *
 * O objeto devolvido anota cada campo que o componente lê, e o componente só
 * redesenha quando um desses campos muda. Antes, qualquer mudança — cada tecla
 * no formulário de gasto — redesenhava todas as telas que usam o contexto.
 *
 * As ações (`handle…`, `set…`, `reset…`) têm identidade fixa e sempre chamam a
 * versão mais recente, então lê-las nunca causa redesenho. As funções de
 * leitura (`getTotalPagoParcial`, `isMesFechado`…) são comparadas como qualquer
 * valor: quem as usa no render continua acompanhando o dado por trás delas.
 */
export function useAppContext(): AppContextType {
  const loja = useContext(AppContext);
  if (!loja) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  const lidos = useRef(new Map<Campo, unknown>());
  const versao = useRef(0);

  const assinar = useCallback(
    (avisar: () => void) => {
      loja.ouvintes.add(avisar);
      return () => {
        loja.ouvintes.delete(avisar);
      };
    },
    [loja]
  );
  const versaoAtual = () => {
    for (const [campo, visto] of lidos.current) {
      if (Object.is(visto, lerCampo(loja, campo))) continue;
      for (const c of lidos.current.keys()) lidos.current.set(c, lerCampo(loja, c));
      versao.current++;
      break;
    }
    return versao.current;
  };
  useSyncExternalStore(assinar, versaoAtual);

  return useMemo(
    () =>
      new Proxy({} as AppContextType, {
        get(_alvo, campo) {
          if (typeof campo !== "string") return undefined;
          const valor = lerCampo(loja, campo as Campo);
          lidos.current.set(campo as Campo, valor);
          return valor;
        },
        // Espalhar o contexto (`{ ...ctx }`) lê tudo: assina tudo.
        ownKeys: () => Reflect.ownKeys(loja.atual),
        getOwnPropertyDescriptor(_alvo, campo) {
          if (typeof campo !== "string" || !(campo in loja.atual)) return undefined;
          const valor = lerCampo(loja, campo as Campo);
          lidos.current.set(campo as Campo, valor);
          return { enumerable: true, configurable: true, value: valor };
        },
      }),
    [loja]
  );
}

