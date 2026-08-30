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

/**
 * Lê um valor digitado em pt-BR. Aceita "1.234,56", "1234,56", "1234.56" e
 * "1.234". Devolve null quando não dá para ler com segurança.
 */
export function lerValorEmReais(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, "").replace(/^r\$/i, "");
  if (!limpo) return null;

  let normalizado: string;
  if (limpo.includes(",")) {
    // vírgula manda: ponto vira separador de milhar
    normalizado = limpo.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    // só pontos agrupando milhar, como 1.234
    normalizado = limpo.replace(/\./g, "");
  } else {
    normalizado = limpo;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;

  const valor = Number(normalizado);
  return Number.isFinite(valor) ? Math.round(valor * 100) / 100 : null;
}

const SINGULAR: Record<string, string> = {
  dias: "dia",
  semanas: "semana",
  meses: "mês",
  vezes: "vez",
};

/** "1 dias" fica feio: singulariza a unidade quando a contagem é 1. */
export function formatarContagem(quantidade: number, unidade: string): string {
  const rotulo = quantidade === 1 ? (SINGULAR[unidade] ?? unidade) : unidade;
  return `${formatarNumero(quantidade)} ${rotulo}`;
}

const numeroCompacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "34 mil" no eixo, para o rótulo não ser cortado. */
export function formatarNumeroCompacto(valor: number): string {
  return numeroCompacto.format(valor);
}

/** Tira acento e caixa para a busca não depender de digitação exata. */
export function normalizarParaBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
