import { describe, it, expect } from "vitest";
import { computeTotal, emptyItem } from "./documents";

describe("computeTotal", () => {
  it("returns 0 for an empty list", () => {
    expect(computeTotal([])).toBe(0);
  });

  it("sums quantity times unit price per item", () => {
    expect(
      computeTotal([
        { descripcion: "a", cantidad: 7, valorUnitario: 260000 },
        { descripcion: "b", cantidad: 4, valorUnitario: 70000 },
        { descripcion: "c", cantidad: 4, valorUnitario: 25000 },
      ])
    ).toBe(2200000);
  });

  it("emptyItem starts with quantity 1 and zero price", () => {
    expect(emptyItem()).toEqual({ descripcion: "", cantidad: 1, valorUnitario: 0 });
  });
});
