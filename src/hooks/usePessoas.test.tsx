// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { usePessoas } from "./usePessoas";

// Modo demonstração (sem banco): o limite de todo mês e o só de um mês ficam
// no estado, e `limites` é o que vale no mês da tela.

describe("usePessoas: limite de todo mês e só de um mês", () => {
  const dezembro = new Date(2026, 11, 10);
  const janeiro = new Date(2027, 0, 10);

  it("o do mês vale no lugar do de todo mês, só naquele mês", async () => {
    const { result, rerender } = renderHook(({ mes }) => usePessoas({ user: null, mesVisualizacao: mes }), {
      initialProps: { mes: dezembro },
    });

    await act(async () => {
      await result.current.definirLimite("Ana", 500);
      await result.current.definirLimite("Ana", 800, "2026-12");
    });
    expect(result.current.limitesFixos).toEqual({ Ana: 500 });
    expect(result.current.limitesMes).toEqual({ Ana: { "2026-12": 800 } });
    expect(result.current.limites).toEqual({ Ana: 800 });

    rerender({ mes: janeiro });
    expect(result.current.limites).toEqual({ Ana: 500 });

    // Tirar o do mês volta ao de todo mês.
    rerender({ mes: dezembro });
    await act(async () => {
      await result.current.definirLimite("Ana", null, "2026-12");
    });
    expect(result.current.limitesMes).toEqual({});
    expect(result.current.limites).toEqual({ Ana: 500 });
  });

  it("limite só de um mês sem o de todo mês", async () => {
    const { result, rerender } = renderHook(({ mes }) => usePessoas({ user: null, mesVisualizacao: mes }), {
      initialProps: { mes: dezembro },
    });
    await act(async () => {
      await result.current.definirLimite("Bia", 200, "2026-12");
    });
    expect(result.current.limites).toEqual({ Bia: 200 });
    rerender({ mes: janeiro });
    expect(result.current.limites).toEqual({});
  });
});
