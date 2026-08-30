import { z } from "zod";

import { ehISODate } from "@/lib/date";

export const corSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Use uma cor no formato #rrggbb");

export const dataSchema = z.string().refine(ehISODate, "Data inválida");

export const tipoDeAreaSchema = z.enum(["personal", "professional"]);
export const tipoDeMetaSchema = z.enum(["binary", "numeric", "milestone"]);
export const direcaoSchema = z.enum(["increase", "decrease"]);
export const statusDeMetaSchema = z.enum([
  "active",
  "done",
  "paused",
  "archived",
]);
export const rastreioSchema = z.enum(["boolean", "quantity"]);
export const janelaSchema = z.enum(["day", "week", "month"]);

/* ---------------------------------------------------------------- áreas */

export const areaSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Dê um nome para a área")
    .max(60, "Nome muito longo"),
  kind: tipoDeAreaSchema,
  color: corSchema,
});

export type ValoresDaArea = z.infer<typeof areaSchema>;

/* ---------------------------------------------------------------- metas */

export const metaSchema = z
  .object({
    area_id: z.uuid("Escolha uma área"),
    title: z
      .string()
      .trim()
      .min(1, "Dê um título para a meta")
      .max(120, "Título muito longo"),
    description: z.string().trim().max(500, "Descrição muito longa").nullable(),
    type: tipoDeMetaSchema,
    target_value: z
      .number()
      .min(0, "O alvo não pode ser negativo")
      .max(1_000_000_000)
      .nullable(),
    unit: z.string().trim().max(20, "Unidade muito longa").nullable(),
    direction: direcaoSchema,
    start_date: dataSchema,
    due_date: dataSchema.nullable(),
    status: statusDeMetaSchema,
  })
  .refine(
    (meta) => !meta.due_date || meta.due_date >= meta.start_date,
    "O prazo não pode ser antes do início",
  );

/** O formulário guarda número e nulo como texto. */
export const formularioDeMetaSchema = z
  .object({
    area_id: z.string().min(1, "Escolha uma área"),
    title: z
      .string()
      .trim()
      .min(1, "Dê um título para a meta")
      .max(120, "Título muito longo"),
    description: z.string().trim().max(500, "Descrição muito longa"),
    type: tipoDeMetaSchema,
    target_value: z.string().max(20),
    unit: z.string().trim().max(20, "Unidade muito longa"),
    direction: direcaoSchema,
    start_date: dataSchema,
    due_date: z.string(),
    status: statusDeMetaSchema,
  })
  .refine((meta) => !meta.due_date || ehISODate(meta.due_date), {
    message: "Prazo inválido",
    path: ["due_date"],
  })
  .refine((meta) => !meta.due_date || meta.due_date >= meta.start_date, {
    message: "O prazo não pode ser antes do início",
    path: ["due_date"],
  })
  .refine(
    (meta) =>
      meta.type !== "numeric" ||
      (meta.target_value.trim() !== "" && Number(meta.target_value) > 0),
    { message: "Meta numérica precisa de um alvo", path: ["target_value"] },
  );

export type ValoresDaMeta = z.infer<typeof formularioDeMetaSchema>;

/* -------------------------------------------------------------- hábitos */

export const habitoSchema = z
  .object({
    area_id: z.uuid("Escolha uma área"),
    goal_id: z.uuid().nullable(),
    title: z
      .string()
      .trim()
      .min(1, "Dê um nome para o hábito")
      .max(120, "Nome muito longo"),
    tracking: rastreioSchema,
    unit: z.string().trim().max(20, "Unidade muito longa").nullable(),
    period: janelaSchema,
    target: z
      .number()
      .positive("O alvo precisa ser maior que zero")
      .max(100000, "Alvo acima do limite"),
    weekdays: z.array(z.number().int().min(0).max(6)).nullable(),
  })
  .refine((habito) => habito.period === "day" || habito.weekdays === null, {
    message: "Dias da semana só valem para hábito de janela diária",
    path: ["weekdays"],
  });

export const formularioDeHabitoSchema = z.object({
  area_id: z.string().min(1, "Escolha uma área"),
  goal_id: z.string(),
  title: z
    .string()
    .trim()
    .min(1, "Dê um nome para o hábito")
    .max(120, "Nome muito longo"),
  tracking: rastreioSchema,
  unit: z.string().trim().max(20, "Unidade muito longa"),
  period: janelaSchema,
  // texto no formulário: z.coerce quebra a inferência do resolver
  target: z
    .string()
    .trim()
    .min(1, "Informe o alvo")
    .refine((valor) => {
      const numero = Number(valor);
      return Number.isFinite(numero) && numero > 0 && numero <= 100000;
    }, "O alvo precisa ser um número maior que zero"),
  weekdays: z.array(z.number().int().min(0).max(6)),
});

export type ValoresDoHabito = z.infer<typeof formularioDeHabitoSchema>;

/* ------------------------------------------------------------ categoria */

export const categoriaSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Dê um nome para a categoria")
    .max(40, "Nome muito longo"),
  kind: z.enum(["income", "expense"]),
  color: corSchema,
});

export type ValoresDaCategoria = z.infer<typeof categoriaSchema>;
