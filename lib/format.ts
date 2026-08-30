const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

/** Recebe centavos porque todo cálculo de dinheiro roda em inteiro. */
export function formatarReais(centavos: number): string {
  return moeda.format(centavos / 100);
}

export function formatarReaisCompacto(centavos: number): string {
  return moedaCompacta.format(centavos / 100);
}

export function formatarNumero(valor: number, casas = 0): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

/** 0.73 vira "73%". */
export function formatarPercentual(fracao: number, casas = 0): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(fracao);
}
