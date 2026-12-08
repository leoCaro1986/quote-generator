/**
 * Formats an integer amount of Colombian pesos (COP) using the local
 * convention: "$ " prefix and a dot as the thousands separator, no decimals.
 * Example: 2200000 -> "$ 2.200.000"
 */
export function formatCOP(pesos: number): string {
  const rounded = Math.round(pesos);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded).toString();
  const withDots = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}$ ${withDots}`;
}
