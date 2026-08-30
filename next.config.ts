import type { NextConfig } from "next";

/**
 * O app é exportado como site estático e servido pelo GitHub Pages, então todo
 * acesso ao banco acontece no navegador. BASE_PATH só é definido no build de
 * publicação; em desenvolvimento fica vazio e o app roda na raiz.
 */
const base = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: base,
  trailingSlash: true,
  images: { unoptimized: true },
  // o selo do dev cobre a primeira aba da barra inferior no mobile
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: base },
};

export default nextConfig;
