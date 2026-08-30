/**
 * Dinheiro entra e sai do banco como numeric(12,2) e é calculado em centavos.
 * Nenhuma soma de valor financeiro acontece em ponto flutuante.
 */

export function paraCentavos(valorEmReais: number): number {
  return Math.round(valorEmReais * 100);
}

export function paraReais(centavos: number): number {
  return Math.round(centavos) / 100;
}

export function somarCentavos(valores: readonly number[]): number {
  return valores.reduce((total, valor) => total + valor, 0);
}
