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

> Não rode `npm run build` com o `npm run dev` de pé: os dois escrevem em
> `.next` e o servidor de desenvolvimento passa a responder 500. Se acontecer,
> pare o dev, apague `.next` e suba de novo.

## Telas

| rota       | o que faz                                                        |
| ---------- | ---------------------------------------------------------------- |
| `/today`   | check-in do dia, com lançamento financeiro rápido                |
| `/`        | painel com metas, streaks, heatmap, gráficos e financeiro do mês |
| `/goals`   | CRUD de áreas, metas e hábitos                                   |
| `/finance` | livro-caixa com filtros, totais, CSV e CRUD de categorias        |
| `/history` | check-ins do período, com busca na anotação                      |
| `/login`   | magic link, ligado só quando o Supabase entrar                   |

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
| `npm run icones`    | regera os PNG do PWA a partir da marca |

## Estrutura

```
app/
  (app)/            painel, hoje, metas, finanças, histórico
  (auth)/login/     magic link
  manifest.ts       manifesto do PWA
actions/            server actions
components/
  ui/               shadcn
  shell/            navegação, marca, tema
  common/           blocos reaproveitados
  checkin/ dashboard/ goals/ finance/ history/
lib/
  domain/           regras puras e testáveis (streak, progresso, ritmo, dinheiro)
  data/             contrato do repositório, tipos das linhas e implementações
  schemas/          Zod compartilhado entre formulário e action
  date.ts           fuso, ISODate e formatação
  format.ts         moeda, número e percentual em pt-BR
scripts/            geração dos ícones
tests/              Vitest sobre lib/domain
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
- A semana começa na segunda, e a janela corrente em andamento não quebra
  streak.
- Client Component só onde há estado, evento ou API de browser. Server
  Component não passa função para Client Component: formatação viaja como
  descritor.
- Páginas que leem dados são `force-dynamic`, senão o build congela o "hoje".
- Cor de gráfico sai de `--chart-1` a `--chart-6`, em ordem fixa e validada
  para daltonismo nos dois temas. Verde, âmbar e vermelho são reservados para
  estado.

## PWA

`app/manifest.ts` mais os PNG em `public/` deixam o app instalável na tela de
início. O service worker em `public/sw.js` guarda só o que é imutável (pacotes
com hash e ícones); HTML e dados nunca entram no cache, e ele só é registrado
em produção.

Para mudar a marca, edite `scripts/gerar-icones.mjs` e rode `npm run icones`.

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
