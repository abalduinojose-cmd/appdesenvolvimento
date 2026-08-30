/**
 * Erro de regra de negócio: a mensagem é escrita para o usuário ler, então a
 * action pode devolvê-la direto para a tela.
 */
export class ErroDeRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeRegra";
  }
}

export function mensagemDoErro(erro: unknown, padrao: string): string {
  if (erro instanceof ErroDeRegra) return erro.message;
  if (erro instanceof Error && erro.message) return erro.message;
  return padrao;
}
