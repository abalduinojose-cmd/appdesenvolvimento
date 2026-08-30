import { z } from "zod";

import { ehISODate, hojeISO } from "@/lib/date";

export const dataDeCheckinSchema = z
  .string()
  .refine(ehISODate, "Data inválida")
  .refine((data) => data <= hojeISO(), "Não dá para preencher um dia futuro");

export const registroDeHabitoSchema = z.object({
  habit_id: z.uuid(),
  done: z.boolean().nullable(),
  amount: z.number().min(0, "Valor negativo").max(100000).nullable(),
});

export const checkinSchema = z.object({
  entry_date: dataDeCheckinSchema,
  mood: z.number().int().min(1).max(5).nullable(),
  energy: z.number().int().min(1).max(5).nullable(),
  day_score: z.number().int().min(1).max(10).nullable(),
  notes: z.string().max(2000, "Texto muito longo").nullable(),
  habitos: z.array(registroDeHabitoSchema).max(60),
});

export type ValoresDoCheckin = z.infer<typeof checkinSchema>;

/** O que o formulário valida no cliente: a nota fica como texto vazio. */
export const checkinDoFormularioSchema = checkinSchema.extend({
  notes: z.string().max(2000, "Texto muito longo"),
});

export type ValoresDoFormularioDeCheckin = z.infer<
  typeof checkinDoFormularioSchema
>;
