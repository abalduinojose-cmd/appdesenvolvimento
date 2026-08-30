# Painel de metas

Dashboard privado de metas pessoais e profissionais com check-in diário.
Next.js 15 (App Router), React 19, TypeScript strict, Tailwind v4, shadcn/ui
sobre Radix, Zod, react-hook-form, Recharts e date-fns no fuso
`America/Sao_Paulo`.

O app é exportado como site estático e publicado no GitHub Pages. Não há
servidor: o navegador fala direto com o Postgres do Supabase.

## Rodar local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Preencha as duas variáveis do `.env.local` antes de subir. O app abre em
http://localhost:5228 e lê o mesmo banco da versão publicada. Sem as
variáveis as telas mostram erro de carga: não existe mais base local.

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

## Scripts

| comando               | o que faz                                    |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | servidor de desenvolvimento na 5228          |
| `npm run build`       | build de produção, sai em `out/`             |
| `npm run build:pages` | build com basePath e cópia para `docs/`      |
| `npm run typecheck`   | `tsc --noEmit`                               |
| `npm run lint`        | ESLint                                       |
| `npm run test`        | Vitest sobre `lib/domain`                    |
| `npm run format`      | Prettier                                     |
| `npm run icones`      | regera os PNG do PWA a partir da marca       |
| `npm run tipos`       | gera os tipos do banco em `types.gerados.ts` |

## Estrutura

```
app/
  (app)/            painel, hoje, metas, finanças, histórico
  manifest.ts       manifesto do PWA
actions/            mutações, chamadas do navegador
components/
  ui/               shadcn
  shell/            navegação, marca, tema
  common/           blocos reaproveitados, carregando e erro
  checkin/ dashboard/ goals/ finance/ history/
lib/
  domain/           regras puras e testáveis (streak, progresso, ritmo, dinheiro)
  data/             contrato do repositório, tipos das linhas e adapter
  supabase/         cliente do navegador e configuração
  schemas/          Zod compartilhado entre formulário e mutação
  use-dados.ts      busca no cliente e recarga depois de gravar
  date.ts           fuso, ISODate e formatação
  format.ts         moeda, número e percentual em pt-BR
scripts/            geração dos ícones e build de publicação
docs/               saída do build publicada pelo Pages, não editar à mão
tests/              Vitest sobre lib/domain
```

## Camada de dados

`lib/data/repo.ts` define o contrato e `lib/data/supabase/repo.ts` é a única
implementação. A troca acontece em `lib/data/index.ts`: nenhuma tela conhece o
Supabase.

Como não há servidor, cada página é Client Component e busca os dados com
`useDados`. Depois de gravar, quem gravou chama `recarregar()`, no lugar do
antigo `revalidatePath`.

Os tipos em `lib/data/types.ts` espelham o schema do Postgres. `npm run tipos`
gera `lib/data/types.gerados.ts` para conferir divergências no compilador.

## Convenções

- Data do check-in é `date` puro (`YYYY-MM-DD`), nunca timestamp. O dia é
  resolvido em `America/Sao_Paulo` antes de virar string.
- Dinheiro é `numeric(12,2)` no banco e centavos inteiros no cálculo
  (`lib/domain/money.ts`). Nada de ponto flutuante em valor financeiro.
- A semana começa na segunda, e a janela corrente em andamento não quebra
  streak.
- O "hoje" é lido no navegador, então nada congela no build.
- Cor de gráfico sai de `--chart-1` a `--chart-6`, em ordem fixa e validada
  para daltonismo nos dois temas. Verde, âmbar e vermelho são reservados para
  estado.
- Texto acentuado não vai para o SQL Editor pela área de transferência do
  Windows: os acentos chegam quebrados no banco. Use `supabase db push`.

## PWA

`app/manifest.ts` mais os PNG em `public/` deixam o app instalável na tela de
início. O service worker em `public/sw.js` guarda só o que é imutável (pacotes
com hash e ícones); HTML e dados nunca entram no cache, e ele só é registrado
em produção.

Publicado em subpasta, o `basePath` não entra sozinho nos caminhos de dentro do
manifesto nem no registro do worker: os dois colam o prefixo à mão a partir de
`BASE`, em `lib/supabase/config.ts`.

Para mudar a marca, edite `scripts/gerar-icones.mjs` e rode `npm run icones`.

## Acesso

O app **não tem login**, por decisão do dono. Não há tela de entrar, nem senha,
nem link por e-mail: quem abre a URL usa o painel.

Como o site é estático e público, isso tem um custo que precisa estar escrito:

1. **A chave anônima está no bundle.** Ela precisa do prefixo `NEXT_PUBLIC_`
   para entrar no JavaScript em tempo de build, e esse JavaScript é baixável
   por qualquer um que abra o endereço.
2. **A RLS está ligada, mas aberta.** As políticas liberam a role `anon` em
   leitura e escrita. É deliberado, e está comentado nas migrations.

Ou seja: **quem tiver o endereço tem acesso total**, de leitura e de escrita.
Não divulgue o link e não deixe a aba aberta em máquina de terceiros.

No dia em que houver login, é trocar `using (true)` por
`(select auth.uid()) = user_id` e ligar o Auth: a coluna `user_id` já existe em
todas as tabelas.

## Supabase

### 1. Criar o projeto

1. Em [supabase.com](https://supabase.com), crie um projeto na região
   South America (São Paulo).
2. Em **Project Settings → API**, copie a _Project URL_ e a chave _publishable_.
3. Crie o `.env.local` a partir do `.env.example` e cole as duas.

### 2. Rodar as migrations

```bash
npx supabase link --project-ref SEU_REF
npx supabase db push
```

As migrations em `supabase/migrations/` criam, nesta ordem: o schema com os
enums, as tabelas e os índices; a RLS; as funções `habit_streaks` e
`habit_period_progress` e as views `goal_progress`, `finance_monthly` e
`finance_monthly_by_category`; e a configuração inicial.

**O banco nasce zerado de propósito.** Só a configuração é semeada: as áreas,
os cinco hábitos, a meta financeira e as nove categorias. Nenhum check-in,
nenhum lançamento. O primeiro número é o do primeiro dia de verdade.

### Plano gratuito

O projeto **pausa depois de sete dias sem acesso**, e quando isso acontece o
hostname sai do DNS e o app passa a falhar calado. Usar o painel todo dia já
evita. Se pausar, é só reativar pelo dashboard.

## Publicar no GitHub Pages

O CI em `.github/workflows/ci.yml` roda `install`, `typecheck`, `lint`,
`format:check` e `test` em PR e em push na `main`. Ele não publica.

A publicação é um build local commitado:

```bash
npm run build:pages
```

`scripts/build-pages.mjs` roda o build com `BASE_PATH=/appdesenvolvimento`,
copia `out/` para `docs/`, cria o `.nojekyll` (sem ele o Pages ignora `_next`)
e duplica o `index.html` em `404.html`. Depois é só commitar `docs/` e dar
push.

Em **Settings → Pages**, a origem é o branch `main` e a pasta `/docs`. O
endereço final é https://abalduinojose-cmd.github.io/appdesenvolvimento/.

Publicar de outra subpasta é mudar `BASE_PATH`: nada mais depende do nome.
