import { describe, expect, it } from "vitest";
import { dataNaFatura, mesDaFatura } from "./fatura";
import type { CartaoCredito } from "../types";

const cartao = { id: "c", nome: "Nu", melhor_dia_compra: 3, dia_vencimento: 10 } as CartaoCredito;

describe("escolher a fatura de um dividido", () => {
  it("a data escolhida cai na fatura pedida, para trás e para frente", () => {
    const natural = mesDaFatura("2026-12-13", cartao);
    expect(natural).toBe("2027-01");
    for (const mes of ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03"]) {
      expect(mesDaFatura(dataNaFatura(cartao, mes, 13), cartao)).toBe(mes);
    }
  });
});
