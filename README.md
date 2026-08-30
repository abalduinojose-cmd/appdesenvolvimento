# Painel de metas

Dashboard privado de metas pessoais e profissionais com check-in diário.
Next.js 15 (App Router), React 19, TypeScript strict, Tailwind v4, shadcn/ui
sobre Radix, Zod, react-hook-form, Recharts e date-fns no fuso
`America/Sao_Paulo`.

## Rodar local

```bash
npm install
npm run dev
```

O app sobe em http://localhost:5228.

Na primeira execução o app cria `.data/db.json` com um ano de dados semeados
(hábitos, check-ins e lançamentos financeiros). O arquivo fica fora do git.
Para recomeçar do zero:

```bash
npm run seed
```

## Scripts

| comando             | o que faz                              |
| ------------------- | -------------------------------------- |
| `npm run dev`       | servidor de desenvolvimento na 5228    |
| `npm run build`     | build de produção                      |
| `npm run typecheck` | `tsc --noEmit`                         |
| `npm run lint`      | ESLint                                 |
| `npm run test`      | Vitest sobre `lib/domain`              |
| `npm run format`    | Prettier                               |
| `npm run seed`      | apaga a base local para semear de novo |

## Estrutura

```
app/
  (app)/            painel, hoje, metas, finanças, histórico
  (auth)/login/     magic link
components/
  ui/               shadcn
  shell/            navegação, marca, tema
  common/           blocos reaproveitados
lib/
  domain/           regras puras e testáveis (streak, progresso, ritmo, dinheiro)
  data/             contrato do repositório, tipos das linhas e implementações
  date.ts           fuso, ISODate e formatação
  format.ts         moeda, número e percentual em pt-BR
```

## Camada de dados

`lib/data/repo.ts` define o contrato. Hoje a implementação é `lib/data/mock/`,
que persiste em `.data/db.json`. O adapter do Supabase entra em
`lib/data/supabase/` na última fase, e a troca acontece só em
`lib/data/index.ts`: nenhuma página ou server action precisa mudar.

Os tipos em `lib/data/types.ts` espelham o schema alvo do Postgres. Quando o
banco existir, eles são substituídos por `supabase gen types typescript` e o
compilador aponta qualquer divergência.

## Convenções

- Data do check-in é `date` puro (`YYYY-MM-DD`), nunca timestamp. O dia é
  resolvido em `America/Sao_Paulo` antes de virar string.
- Dinheiro é `numeric(12,2)` no banco e centavos inteiros no cálculo
  (`lib/domain/money.ts`). Nada de ponto flutuante em valor financeiro.
- A semana começa na segunda.
- Client Component só onde há estado, evento ou API de browser.

## Supabase e deploy

Entram na última fase. O `.env.example` já lista as variáveis que serão
necessárias:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SITE_URL
```

Nenhuma chave é versionada.
