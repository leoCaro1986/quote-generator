import { describe, it, expect } from "vitest";
import { formatCOP } from "./money";

describe("formatCOP", () => {
  it("formats whole pesos with dot thousands and the COP convention", () => {
    expect(formatCOP(0)).toBe("$ 0");
    expect(formatCOP(999)).toBe("$ 999");
    expect(formatCOP(1000)).toBe("$ 1.000");
    expect(formatCOP(260000)).toBe("$ 260.000");
    expect(formatCOP(1820000)).toBe("$ 1.820.000");
    expect(formatCOP(2200000)).toBe("$ 2.200.000");
  });

  it("rounds decimals to the nearest peso", () => {
    expect(formatCOP(2199999.6)).toBe("$ 2.200.000");
  });

  it("formats negatives with a leading minus", () => {
    expect(formatCOP(-12500)).toBe("-$ 12.500");
  });
});
