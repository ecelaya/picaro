// useGrouping "always": en español, Intl no separa los miles de cuatro cifras.
const euros = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  useGrouping: "always",
});

export const formatEuros = (amount: number) => euros.format(amount);
