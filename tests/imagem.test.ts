import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";
import { Resvg } from "@resvg/resvg-wasm";

import { ALTURA, CORES, descricaoDaPartida, imagemDaPartida, LARGURA } from "@/imagem-core";
import { criarDesenhista, versaoDaImagem } from "@/imagem-store";
import { comPrevia } from "@/pagina-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";

const jogo = (id: string, mudancas: Partial<Partida> = {}): Partida => ({
  ...ACERVO.partidas.find((partida) => partida.id === id)!,
  ...mudancas,
});
const textos = (partida: Partida): string[] =>
  [...imagemDaPartida(partida, ACERVO).matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);

test("jogo marcado: clubes, estado, data, local e grupo, sem placar", () => {
  assert.deepEqual(textos(jogo("g08-1")), [
    "COPINHA 2027", "Grupo 8", "RS", "Real Soccer", "SP", "TIR", "Tirol", "CE", "×",
    "Domingo, 3 de janeiro, 08:45", "Estádio Walter Ribeiro, Sorocaba",
  ]);
});

test("placar só de jogo terminado: o de agora ficaria velho na conversa", () => {
  const aoVivo = jogo("g08-1", { situacao: "ao-vivo", gols: [1, 0] });
  assert.deepEqual(textos(aoVivo), textos(jogo("g08-1")));
  assert.doesNotMatch(descricaoDaPartida(aoVivo, ACERVO), /1 × 0|vivo/);

  const fim = jogo("mm-01", { situacao: "encerrado", gols: [1, 1], penaltis: [4, 5] });
  for (const parte of ["1 × 1", "pênaltis 4 × 5", "Encerrado", "12 ou 13/01", "Local a definir", "1º do", "grupo 1"])
    assert.ok(textos(fim).includes(parte), parte);
  assert.equal(
    descricaoDaPartida(fim, ACERVO),
    "Encerrado: 1 × 1 (pênaltis 4 × 5) · 12 ou 13/01 · 2ª fase, partida 1",
  );
});

test("adiado não mostra a data antiga; W.O. sem placar não inventa um", () => {
  const adiado = jogo("g08-1", { situacao: "adiado" });
  assert.ok(textos(adiado).includes("Adiado"));
  assert.ok(!textos(adiado).some((texto) => texto.includes("janeiro")));
  assert.doesNotMatch(descricaoDaPartida(adiado, ACERVO), /janeiro/);
  assert.ok(textos(jogo("g08-1", { situacao: "wo" })).includes("W.O."));
});

test("todo clube tem o escudo do site, e as iniciais cabem nele", () => {
  for (const clube of ACERVO.clubes) {
    const svg = imagemDaPartida(jogo("g08-1", { mandante: { tipo: "clube", clube: clube.id } }), ACERVO);
    const [, x, largura] = svg.match(/<rect x="(\d+)" y="154" width="(\d+)" height="150" rx="25"/)!;
    const [esquerda, direita] = medir(svg.match(/<text x="235" y="251"[^>]*>[^<]*<\/text>/)![0]);
    assert.ok(esquerda >= Number(x) + 15 && direita <= Number(x) + Number(largura) - 15, clube.nome);
  }
  assert.doesNotMatch(imagemDaPartida(jogo("mm-33"), ACERVO), /rx="25"/);
});

test("as cores são as do tema claro do site", () => {
  const claro = readFileSync("src/index.css", "utf8").match(/\[data-tema="claro"\] \{([^}]*)\}/)![1]!;
  for (const [nome, cor] of Object.entries(CORES)) assert.ok(claro.includes(`--${nome}: ${cor};`), nome);
});

test("a prévia tem endereços completos e texto escapado", () => {
  const html = comPrevia("<head></head>", {
    titulo: `A "B" $& <c>`, descricao: "d", pagina: "/partida/x", imagem: "/i.png?v=1", largura: 1, altura: 2,
  });
  assert.match(html, /og:title" content="A &quot;B&quot; \$&amp; &lt;c&gt;"/);
  assert.match(html, /og:url" content="https:\/\/copinha\.mpbarbosa\.com\/partida\/x"/);
  assert.match(html, /og:image" content="https:\/\/copinha\.mpbarbosa\.com\/i\.png\?v=1"/);
  assert.match(html, /<\/head>$/);
});

const arquivoDeFonte = (nome: string) => new Uint8Array(readFileSync(path.join("node_modules/@fontsource", nome)));
const fontBuffers = [
  "anton/files/anton-latin-400-normal.woff2",
  "archivo-narrow/files/archivo-narrow-latin-400-normal.woff2",
  "archivo-narrow/files/archivo-narrow-latin-700-normal.woff2",
].map(arquivoDeFonte);
/** Onde o texto começa e termina, medido com a fonte de verdade. */
const medir = (elemento: string): [number, number] => {
  const desenho = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}">${elemento}</svg>`,
    { font: { fontBuffers, defaultFontFamily: "Archivo Narrow" } },
  );
  const caixa = desenho.getBBox()!;
  desenho.free();
  return [caixa.x, caixa.x + caixa.width];
};

const desenhar = criarDesenhista(path.resolve("node_modules"));
// `medir` usa o mesmo programa, que o primeiro desenho prepara.
before(() => desenhar("g08-1", imagemDaPartida(jogo("g08-1"), ACERVO)));

test("sai um PNG do tamanho certo, refeito só quando algo muda", async () => {
  const antes = imagemDaPartida(jogo("g08-1"), ACERVO);
  const depois = imagemDaPartida(jogo("g08-1", { situacao: "encerrado", gols: [2, 1] }), ACERVO);
  const png = await desenhar("g08-1", antes);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [LARGURA, ALTURA]);
  assert.equal(await desenhar("g08-1", antes), png);
  assert.notDeepEqual(await desenhar("g08-1", depois), png);
  assert.notEqual(versaoDaImagem(antes), versaoDaImagem(depois));
});

test("nenhum nome de clube, vaga ou estádio encosta no placar ou sai da imagem", () => {
  const vistos = new Set<string>();
  const conferir = (partida: Partida) => {
    const elementos = imagemDaPartida(partida, ACERVO).match(/<text [^>]*>[^<]*<\/text>/g)!;
    for (const elemento of elementos) {
      if (vistos.has(elemento)) continue;
      vistos.add(elemento);
      const [esquerda, direita] = medir(elemento);
      const x = Number(elemento.match(/ x="(\d+)"/)![1]);
      const [minimo, maximo] = x === 235 ? [20, 440] : x === LARGURA - 235 ? [760, 1180] : [40, 1160];
      assert.ok(esquerda >= minimo && direita <= maximo, `${elemento}: ${esquerda} a ${direita}`);
    }
  };
  for (const partida of ACERVO.partidas) conferir(partida);
  for (const { id } of ACERVO.sedes) conferir(jogo("g08-1", { sede: id }));
  // O placar mais largo cabe entre as duas colunas.
  const goleada = imagemDaPartida(jogo("g08-1", { situacao: "encerrado", gols: [10, 11], penaltis: [12, 11] }), ACERVO);
  for (const parte of ["10 × 11", "pênaltis 12 × 11"]) {
    const [esquerda, direita] = medir(goleada.match(new RegExp(`<text [^>]*>${parte}</text>`))![0]);
    assert.ok(esquerda >= 440 && direita <= 760, `${parte}: ${esquerda} a ${direita}`);
  }
});
