import { describe, expect, it } from "vitest";

import {
  ehCobradoEm,
  fracaoDoAlvo,
  limitesDaJanela,
  realizadoNaJanela,
  ritmoDaJanela,
} from "@/lib/domain/progress";
import { paraCentavos, paraReais, somarCentavos } from "@/lib/domain/money";
import {
  chaveDaSemana,
  fimDaSemana,
  inicioDaSemana,
  inicioDoMes,
  fimDoMes,
} from "@/lib/domain/week";
import { criarHabito, quantidade } from "./fixtures";

describe("janelas", () => {
  it("a semana começa na segunda e termina no domingo", () => {
    // 2026-08-26 é uma quarta
    expect(inicioDaSemana("2026-08-26")).toBe("2026-08-24");
    expect(fimDaSemana("2026-08-26")).toBe("2026-08-30");
  });

  it("domingo pertence à semana que começou na segunda anterior", () => {
    expect(inicioDaSemana("2026-08-30")).toBe("2026-08-24");
  });

  it("a virada de mês não muda a semana", () => {
    expect(inicioDaSemana("2026-09-01")).toBe("2026-08-31");
    expect(chaveDaSemana("2026-08-31")).toBe(chaveDaSemana("2026-09-06"));
  });

  it("resolve os limites de cada tipo de janela", () => {
    expect(limitesDaJanela("day", "2026-08-26")).toEqual({
      de: "2026-08-26",
      ate: "2026-08-26",
    });
    expect(limitesDaJanela("week", "2026-08-26")).toEqual({
      de: "2026-08-24",
      ate: "2026-08-30",
    });
    expect(limitesDaJanela("month", "2026-08-26")).toEqual({
      de: "2026-08-01",
      ate: "2026-08-31",
    });
  });

  it("fecha fevereiro certo em ano bissexto", () => {
    expect(inicioDoMes("2028-02-15")).toBe("2028-02-01");
    expect(fimDoMes("2028-02-15")).toBe("2028-02-29");
  });
});

describe("realizado na janela", () => {
  const habito = criarHabito({ period: "week", target: 20, unit: "clientes" });

  const registros = [
    quantidade("2026-08-24", 5),
    quantidade("2026-08-25", 8),
    quantidade("2026-08-26", 4),
    quantidade("2026-09-01", 9, "habito-1"),
    quantidade("2026-08-25", 100, "outro-habito"),
  ];

  it("soma só o hábito e só os dias da janela", () => {
    const janela = limitesDaJanela("week", "2026-08-26");
    expect(realizadoNaJanela(habito, registros, janela)).toBe(17);
  });

  it("ignora o dia aberto para o formulário somar o valor da tela", () => {
    const janela = limitesDaJanela("week", "2026-08-26");
    expect(realizadoNaJanela(habito, registros, janela, "2026-08-26")).toBe(13);
  });

  it("devolve zero quando a semana não tem registro nenhum", () => {
    const janela = limitesDaJanela("week", "2026-07-06");
    expect(realizadoNaJanela(habito, registros, janela)).toBe(0);
  });
});

describe("ritmo", () => {
  const janela = { de: "2026-08-24", ate: "2026-08-30" };

  it("aponta atraso quando o realizado fica abaixo do esperado", () => {
    // quarta é o 3º dia de 7: esperado 8,57 de 20
    const ritmo = ritmoDaJanela(4, 20, "2026-08-26", janela);
    expect(ritmo.noRitmo).toBe(false);
    expect(ritmo.restante).toBe(16);
    expect(ritmo.diasRestantes).toBe(4);
  });

  it("considera no ritmo quem está acima da proporção da janela", () => {
    expect(ritmoDaJanela(12, 20, "2026-08-26", janela).noRitmo).toBe(true);
  });

  it("continua no ritmo depois de bater o alvo, mesmo no último dia", () => {
    const ritmo = ritmoDaJanela(20, 20, "2026-08-30", janela);
    expect(ritmo.noRitmo).toBe(true);
    expect(ritmo.restante).toBe(0);
  });
});

describe("hábito com dias marcados", () => {
  const habito = criarHabito({ weekdays: [1, 3, 5] });

  it("só é cobrado nos dias escolhidos", () => {
    expect(ehCobradoEm(habito, "2026-08-24")).toBe(true); // segunda
    expect(ehCobradoEm(habito, "2026-08-25")).toBe(false); // terça
    expect(ehCobradoEm(habito, "2026-08-30")).toBe(false); // domingo
  });

  it("hábito de janela longa é sempre cobrado", () => {
    const semanal = criarHabito({ period: "week", weekdays: [1] });
    expect(ehCobradoEm(semanal, "2026-08-30")).toBe(true);
  });
});

describe("fração do alvo", () => {
  it("passa de 100% quando o realizado supera o alvo", () => {
    expect(fracaoDoAlvo(90, 60)).toBe(1.5);
  });

  it("não divide por zero", () => {
    expect(fracaoDoAlvo(0, 0)).toBe(0);
    expect(fracaoDoAlvo(3, 0)).toBe(1);
  });
});

describe("dinheiro", () => {
  it("converte reais em centavos sem erro de ponto flutuante", () => {
    expect(paraCentavos(1234.56)).toBe(123456);
    expect(paraCentavos(0.1 + 0.2)).toBe(30);
    expect(paraCentavos(19.99)).toBe(1999);
  });

  it("soma em centavos e volta para reais", () => {
    const total = somarCentavos([
      paraCentavos(0.1),
      paraCentavos(0.2),
      paraCentavos(1850.45),
    ]);
    expect(total).toBe(185075);
    expect(paraReais(total)).toBe(1850.75);
  });

  it("fecha o saldo do mês igual à soma manual", () => {
    const receitas = [4500.9, 1200.15, 780.5].map(paraCentavos);
    const despesas = [1450.35, 320.8, 189.9, 60.5].map(paraCentavos);
    const saldo = somarCentavos(receitas) - somarCentavos(despesas);
    expect(paraReais(saldo)).toBe(4460);
  });
});
