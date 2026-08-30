/**
 * Gera a versão publicada no GitHub Pages.
 *
 * O Pages serve o repositório em subpasta (/appdesenvolvimento/), então o build
 * precisa do basePath. O resultado vai para docs/ porque é a única pasta, além
 * da raiz, que o Pages aceita servir direto do branch.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const BASE_PATH = process.env.BASE_PATH ?? "/appdesenvolvimento";
const saida = resolve(RAIZ, "out");
const destino = resolve(RAIZ, "docs");

rmSync(saida, { recursive: true, force: true });

const build = spawnSync("npx", ["next", "build"], {
  cwd: RAIZ,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, BASE_PATH },
});

if (build.status !== 0) process.exit(build.status ?? 1);

if (!existsSync(saida)) {
  console.error(
    "o build não gerou out/: confira output: export no next.config",
  );
  process.exit(1);
}

rmSync(destino, { recursive: true, force: true });
cpSync(saida, destino, { recursive: true });

// sem isso o Jekyll do Pages engole tudo que começa com _ (ou seja, _next)
writeFileSync(resolve(destino, ".nojekyll"), "");

// o Pages devolve 404.html em rota desconhecida; servindo o app o link fundo abre
const inicial = resolve(destino, "index.html");
if (existsSync(inicial)) cpSync(inicial, resolve(destino, "404.html"));

console.log(`docs/ pronto para publicar em ${BASE_PATH}/`);
