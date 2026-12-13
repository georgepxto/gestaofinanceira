import { describe, expect, it } from "vitest";
import { situacaoDoLimite } from "./limites";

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
