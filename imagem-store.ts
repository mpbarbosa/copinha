/** Transforma o SVG em PNG, o formato que os aplicativos de mensagem aceitam. */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { initWasm, Resvg } from "@resvg/resvg-wasm";

const FONTES = [
  "@fontsource/anton/files/anton-latin-400-normal.woff2",
  "@fontsource/archivo-narrow/files/archivo-narrow-latin-400-normal.woff2",
  "@fontsource/archivo-narrow/files/archivo-narrow-latin-700-normal.woff2",
];
const PROGRAMA = "@resvg/resvg-wasm/index_bg.wasm";

/** Muda quando a imagem muda, para que ninguém reaproveite a antiga. */
export const versaoDaImagem = (svg: string): string =>
  createHash("sha256").update(svg).digest("hex").slice(0, 10);

/**
 * `pasta` é `node_modules` em desenvolvimento e `dist/imagem` em produção, onde
 * `scripts/build.sh` copia só os arquivos acima.
 */
export const criarDesenhista = (pasta: string) => {
  const ler = (arquivo: string) =>
    new Uint8Array(
      readFileSync(path.join(pasta, pasta.endsWith("node_modules") ? arquivo : path.basename(arquivo))),
    );
  let preparo: Promise<Uint8Array[]> | undefined;
  /** Uma por partida, a mais recente: o total nunca passa do número de jogos. */
  const prontas = new Map<string, { svg: string; png: Buffer }>();

  // Só na primeira imagem: o site sobe sem gastar memória com isto.
  const preparar = async () => {
    await initWasm(ler(PROGRAMA));
    return FONTES.map(ler);
  };

  return async (id: string, svg: string): Promise<Buffer> => {
    preparo ??= preparar();
    const fontBuffers = await preparo;
    const pronta = prontas.get(id);
    if (pronta?.svg === svg) return pronta.png;

    const desenho = new Resvg(svg, {
      font: { fontBuffers, defaultFontFamily: "Archivo Narrow" },
    });
    const imagem = desenho.render();
    const png = Buffer.from(imagem.asPng());
    // A memória do programa não é devolvida sozinha.
    imagem.free();
    desenho.free();
    prontas.set(id, { svg, png });
    return png;
  };
};
