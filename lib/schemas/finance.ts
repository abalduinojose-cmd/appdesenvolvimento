import { z } from "zod";

import { dataDeCheckinSchema } from "@/lib/schemas/checkin";
import { lerValorEmReais } from "@/lib/format";

export const tipoDeLancamentoSchema = z.enum(["income", "expense"]);

/** O que a server action recebe, já com o valor convertido em número. */
export const lancamentoSchema = z.object({
  entry_date: dataDeCheckinSchema,
  kind: tipoDeLancamentoSchema,
  amount: z
    .number()
    .positive("O valor precisa ser maior que zero")
    .max(9999999.99, "Valor acima do limite"),
  category_id: z.uuid("Escolha uma categoria"),
  description: z.string().max(200, "Descrição muito longa").nullable(),
});

export type LancamentoValidado = z.infer<typeof lancamentoSchema>;

/** O que o formulário valida no cliente, com o valor ainda como texto. */
export const formularioDeLancamentoSchema = z.object({
  kind: tipoDeLancamentoSchema,
  valor: z
    .string()
    .min(1, "Informe o valor")
    .refine((texto) => {
      const valor = lerValorEmReais(texto);
      return valor !== null && valor > 0;
    }, "Valor inválido"),
  category_id: z.string().min(1, "Escolha uma categoria"),
  description: z.string().max(200, "Descrição muito longa"),
});

export type ValoresDoLancamento = z.infer<typeof formularioDeLancamentoSchema>;
