// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TabGastos } from "./TabGastos";

// Mês a mês com lançamentos e limite: a tela abre, conta quem passou do
// limite e mostra a barra do limite da pessoa filtrada.

const contexto = {
  resumoDoMes: [
    { pessoa: "Ana", total: 900, quantidade: 2 },
    { pessoa: "Bia", total: 100, quantidade: 1 },
  ],
  limites: { Ana: 500, Bia: 300 },
  limitesMes: { Ana: { "2026-12": 500 } },
  limitesFixos: { Bia: 300 },
  mesVisualizacao: new Date(2026, 11, 10),
  definirLimite: async () => true,
};

vi.mock("../../context", () => ({ useAppContext: () => contexto }));

afterEach(cleanup);

const nada = () => {};
const props = {
  mesVisualizacao: new Date(2026, 11, 10),
  error: null,
  totalMes: 1000,
  parcelasAtivas: [],
  loading: false,
  resumoMensal: contexto.resumoDoMes,
  filtroPessoaGasto: "",
  setFiltroPessoaGasto: nada,
  filtroTipoGasto: "",
  setFiltroTipoGasto: nada,
  filtroDiaGasto: null,
  setFiltroDiaGasto: nada,
  pessoas: ["Ana", "Bia"],
  observacoesMes: {},
  getObsKey: (p: string) => p,
  getPagamentosParciais: () => [],
  getTotalPagoParcial: () => 0,
  handleAbrirObs: nada,
  handleDesfazerPagamentoParcial: nada,
  handleEditGasto: nada,
  handleDelete: nada,
  setShowPagamentoParcial: nada,
  setValorPagamentoParcial: nada,
  setShowFecharMes: nada,
  setValorPagoFecharMes: nada,
  isMesFechado: () => false,
  getMesFechado: () => null,
  handleDesfazerFechamento: nada,
} as unknown as React.ComponentProps<typeof TabGastos>;

describe("TabGastos (Mês a mês)", () => {
  it("abre com lançamentos e conta quem passou do limite", () => {
    const tela = render(<MemoryRouter><TabGastos {...props} /></MemoryRouter>);
    expect(tela.getByText("Passaram do limite")).toBeTruthy();
    expect(tela.getAllByText("Ana").length).toBeGreaterThan(0);
  });

  it("com a pessoa filtrada, mostra o limite dela no mês", () => {
    const tela = render(<MemoryRouter><TabGastos {...props} filtroPessoaGasto="Ana" /></MemoryRouter>);
    expect(tela.getByText(/limite só de dezembro/)).toBeTruthy();
    expect(tela.getByRole("button", { name: /Alterar limite/ })).toBeTruthy();
  });
});
