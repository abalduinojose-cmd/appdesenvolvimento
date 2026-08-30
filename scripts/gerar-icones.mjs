/**
 * Gera os PNG do PWA a partir da marca do app, sem depender de biblioteca de
 * imagem. Desenha em 3x e reduz por média, que é o suficiente para o traço não
 * sair serrilhado.
 *
 *   node scripts/gerar-icones.mjs
 */
import { crc32, deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const LARANJA = [0xff, 0x9d, 0x2e];
const AZUL = [0x1a, 0x11, 0x49];

/** O mesmo traço do SVG da marca, em um viewBox de 24 por 24. */
const TRACO = [
  [4, 18],
  [10, 11],
  [14, 15],
  [20, 6],
];

const AMPLIACAO = 3;

function desenhar(tamanho, { sangria }) {
  const lado = tamanho * AMPLIACAO;
  const pixels = new Uint8Array(lado * lado * 4);

  const raio = sangria ? 0 : lado * 0.22;
  const escala = sangria ? 0.5 : 0.62;
  const espessura = lado * escala * 0.09;

  const dentroDoFundo = (x, y) => {
    if (sangria) return true;
    const dx = Math.max(raio - x, 0, x - (lado - raio));
    const dy = Math.max(raio - y, 0, y - (lado - raio));
    return dx * dx + dy * dy <= raio * raio;
  };

  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      if (!dentroDoFundo(x + 0.5, y + 0.5)) continue;
      const indice = (y * lado + x) * 4;
      pixels[indice] = LARANJA[0];
      pixels[indice + 1] = LARANJA[1];
      pixels[indice + 2] = LARANJA[2];
      pixels[indice + 3] = 255;
    }
  }

  const mapear = ([px, py]) => [
    lado / 2 + ((px - 12) / 24) * escala * lado,
    lado / 2 + ((py - 12) / 24) * escala * lado,
  ];

  const carimbar = (cx, cy) => {
    const raioDoTraco = espessura / 2;
    const de = Math.max(0, Math.floor(cx - raioDoTraco));
    const ate = Math.min(lado - 1, Math.ceil(cx + raioDoTraco));
    const deY = Math.max(0, Math.floor(cy - raioDoTraco));
    const ateY = Math.min(lado - 1, Math.ceil(cy + raioDoTraco));

    for (let y = deY; y <= ateY; y += 1) {
      for (let x = de; x <= ate; x += 1) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > raioDoTraco * raioDoTraco) continue;

        const indice = (y * lado + x) * 4;
        pixels[indice] = AZUL[0];
        pixels[indice + 1] = AZUL[1];
        pixels[indice + 2] = AZUL[2];
        pixels[indice + 3] = 255;
      }
    }
  };

  for (let i = 0; i < TRACO.length - 1; i += 1) {
    const [x1, y1] = mapear(TRACO[i]);
    const [x2, y2] = mapear(TRACO[i + 1]);
    const distancia = Math.hypot(x2 - x1, y2 - y1);
    const passos = Math.ceil(distancia * 2);

    for (let passo = 0; passo <= passos; passo += 1) {
      const t = passo / passos;
      carimbar(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
    }
  }

  return reduzir(pixels, lado, tamanho);
}

function reduzir(pixels, lado, tamanho) {
  const saida = new Uint8Array(tamanho * tamanho * 4);

  for (let y = 0; y < tamanho; y += 1) {
    for (let x = 0; x < tamanho; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let sy = 0; sy < AMPLIACAO; sy += 1) {
        for (let sx = 0; sx < AMPLIACAO; sx += 1) {
          const indice =
            ((y * AMPLIACAO + sy) * lado + (x * AMPLIACAO + sx)) * 4;
          const alfa = pixels[indice + 3] / 255;
          r += pixels[indice] * alfa;
          g += pixels[indice + 1] * alfa;
          b += pixels[indice + 2] * alfa;
          a += alfa;
        }
      }

      const destino = (y * tamanho + x) * 4;
      if (a > 0) {
        saida[destino] = Math.round(r / a);
        saida[destino + 1] = Math.round(g / a);
        saida[destino + 2] = Math.round(b / a);
      }
      saida[destino + 3] = Math.round((a / (AMPLIACAO * AMPLIACAO)) * 255);
    }
  }

  return saida;
}

function bloco(tipo, dados) {
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo, "latin1"), dados]);
  const verificacao = Buffer.alloc(4);
  verificacao.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, verificacao]);
}

function comoPng(pixels, tamanho) {
  const linhas = Buffer.alloc(tamanho * (tamanho * 4 + 1));
  for (let y = 0; y < tamanho; y += 1) {
    const inicio = y * (tamanho * 4 + 1);
    linhas[inicio] = 0; // filtro "none"
    Buffer.from(
      pixels.buffer,
      pixels.byteOffset + y * tamanho * 4,
      tamanho * 4,
    ).copy(linhas, inicio + 1);
  }

  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(tamanho, 0);
  cabecalho.writeUInt32BE(tamanho, 4);
  cabecalho[8] = 8; // bits por canal
  cabecalho[9] = 6; // RGBA
  cabecalho[10] = 0;
  cabecalho[11] = 0;
  cabecalho[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", cabecalho),
    bloco("IDAT", deflateSync(linhas, { level: 9 })),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}

const ARQUIVOS = [
  { caminho: "app/icon.png", tamanho: 256, sangria: false },
  { caminho: "app/apple-icon.png", tamanho: 180, sangria: true },
  { caminho: "public/icon-192.png", tamanho: 192, sangria: false },
  { caminho: "public/icon-512.png", tamanho: 512, sangria: false },
  { caminho: "public/icon-maskable-512.png", tamanho: 512, sangria: true },
];

for (const arquivo of ARQUIVOS) {
  const pixels = desenhar(arquivo.tamanho, { sangria: arquivo.sangria });
  mkdirSync(dirname(arquivo.caminho), { recursive: true });
  writeFileSync(arquivo.caminho, comoPng(pixels, arquivo.tamanho));
  console.log(`${arquivo.caminho} (${arquivo.tamanho}px)`);
}
