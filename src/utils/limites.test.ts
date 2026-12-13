import { describe, expect, it } from "vitest";
import { lerLimitesPorMes, limiteNoMes, limitesDoMes, situacaoDoLimite } from "./limites";

describe("situacaoDoLimite", () => {
  it("sem limite não tem situação", () => {
    expect(situacaoDoLimite(undefined, 100)).toBeNull();
    expect(situacaoDoLimite(0, 100)).toBeNull();
  });

  it("abaixo de 80% fica normal", () => {
    expect(situacaoDoLimite(500, 100)).toMatchObject({ passou: false, perto: false, restante: 400 });
  });

  it("a partir de 80% fica perto", () => {
    expect(situacaoDoLimite(500, 400)).toMatchObject({ passou: false, perto: true });
    expect(situacaoDoLimite(500, 500)).toMatchObject({ passou: false, perto: true, restante: 0 });
  });

  it("acima do limite passou, mas só avisa", () => {
    expect(situacaoDoLimite(500, 450, 100.1)).toMatchObject({ passou: true, usado: 550.1, restante: -50.1 });
  });
});

describe("limite só de um mês", () => {
  const fixos = { Ana: 500, Bia: 300 };
  const porMes = { Ana: { "2026-12": 800 }, Caio: { "2026-12": 200 } };

  it("o do mês vale no lugar do de todo mês, só naquele mês", () => {
    expect(limiteNoMes(fixos, porMes, "Ana", "2026-12")).toBe(800);
    expect(limiteNoMes(fixos, porMes, "Ana", "2027-01")).toBe(500);
    expect(limiteNoMes(fixos, porMes, "Caio", "2027-01")).toBeUndefined();
  });

  it("junta os dois para o mês", () => {
    expect(limitesDoMes(fixos, porMes, "2026-12")).toEqual({ Ana: 800, Bia: 300, Caio: 200 });
    expect(limitesDoMes(fixos, porMes, "2027-01")).toEqual(fixos);
  });

  it("lê a coluna do banco ignorando o que não é mês nem valor", () => {
    expect(lerLimitesPorMes({ "2026-12": "150.5", x: 3, "2027-01": 0 })).toEqual({ "2026-12": 150.5 });
    expect(lerLimitesPorMes(null)).toEqual({});
  });
});
