/**
 * A imagem que acompanha o link de uma partida, em SVG. Quem recebe o link pode vê-la dias
 * depois, porque os aplicativos a guardam: por isso só traz placar de jogo terminado.
 */

import { clubeDaVaga, diaDe, diaPorExtenso, horaDe } from "@/agenda-core";
import { iniciais } from "@/clube-core";
import {
  diasReservados,
  escaparHtml,
  lugarNoTorneio,
  nomeDaPartida,
  nomeDaVaga,
  NOME_DO_SITE,
} from "@/pagina-core";
import type { Acervo } from "@/route-core";
import type { Partida, Vaga } from "@/src/types";

/** A proporção que WhatsApp, X e Facebook mostram sem cortar. */
export const LARGURA = 1200;
export const ALTURA = 630;

/** O tema claro de `src/index.css`. */
export const CORES = {
  fundo: "#f4f7f6",
  superficie: "#ffffff",
  trilho: "#f1f5f9",
  borda: "#e2e8f0",
  tinta: "#0f172a",
  "tinta-suave": "#475569",
  destaque: "#007a2e",
  "sobre-destaque": "#ffffff",
} as const;

/** Largura de uma letra média, com folga; os testes medem os textos de verdade. */
const LARGURA_DA_LETRA = 0.5;
const LARGURA_DO_NOME = 390;
const LARGURA_DO_RODAPE = 1080;
/** O tamanho "placar" de `Escudo.tsx`, aumentado na mesma proporção. */
const ESCUDO = { largura: 200, altura: 150, canto: 25 };

const terminou = ({ situacao }: Partida): boolean => situacao === "encerrado" || situacao === "wo";

/** Data e hora, os dias reservados à fase ou, num adiado, o aviso. */
const quando = (partida: Partida): string => {
  if (partida.situacao === "adiado") return "Adiado";
  if (partida.inicio) return `${diaPorExtenso(diaDe(partida.inicio))}, ${horaDe(partida.inicio)}`;
  return diasReservados(partida.fase);
};

const onde = (partida: Partida, { sedes }: Pick<Acervo, "sedes">): string | null => {
  const sede = sedes.find(({ id }) => id === partida.sede);
  return sede ? `${sede.estadio}, ${sede.cidade}` : null;
};

const placarFinal = (partida: Partida): string | null =>
  terminou(partida) && partida.gols ? partida.gols.join(" × ") : null;

const penaltisFinais = ({ gols, penaltis }: Partida): string | null =>
  gols && penaltis ? `pênaltis ${penaltis.join(" × ")}` : null;

/** O texto da prévia, que também descreve a imagem para quem não a vê. */
export const descricaoDaPartida = (partida: Partida, acervo: Acervo): string => {
  const placar = placarFinal(partida);
  const penaltis = placar && penaltisFinais(partida);
  const resultado = placar
    ? `${partida.situacao === "wo" ? "W.O." : "Encerrado"}: ${placar}${penaltis ? ` (${penaltis})` : ""}`
    : partida.situacao === "wo" && "W.O.";
  return [resultado, quando(partida), onde(partida, acervo), lugarNoTorneio(partida)]
    .filter(Boolean)
    .join(" · ");
};

/** Em até duas linhas, quebrando onde a mais comprida fica menor. */
const emLinhas = (nome: string): string[] => {
  const palavras = nome.split(" ");
  const quebras = palavras
    .slice(1)
    .map((_, i) => [palavras.slice(0, i + 1).join(" "), palavras.slice(i + 1).join(" ")]);
  const maior = (linhas: string[]) => Math.max(...linhas.map((linha) => linha.length));
  if (nome.length <= 12 || quebras.length === 0) return [nome];
  return quebras.reduce((melhor, linhas) => (maior(linhas) < maior(melhor) ? linhas : melhor));
};

const tamanhoQueCabe = (linhas: string[], largura: number, maximo: number): number =>
  Math.min(
    maximo,
    Math.floor(largura / (LARGURA_DA_LETRA * Math.max(...linhas.map((linha) => linha.length)))),
  );

interface Estilo {
  tamanho: number;
  cor: keyof typeof CORES;
  fonte?: "Anton" | "Archivo Narrow";
  peso?: 400 | 700;
  ancora?: "start" | "middle" | "end";
}

const texto = (
  conteudo: string,
  x: number,
  y: number,
  { tamanho, cor, fonte = "Archivo Narrow", peso = 400, ancora = "middle" }: Estilo,
): string =>
  `<text x="${x}" y="${y}" font-family="${fonte}" font-weight="${peso}" font-size="${tamanho}" ` +
  `fill="${CORES[cor]}" text-anchor="${ancora}">${escaparHtml(conteudo)}</text>`;

const lado = (vaga: Vaga, x: number, acervo: Acervo): string => {
  const clube = clubeDaVaga(vaga, acervo);
  const linhas = emLinhas(nomeDaVaga(vaga, acervo));
  const tamanho = tamanhoQueCabe(linhas, LARGURA_DO_NOME, 54);
  const inicio = clube ? 368 : 300;
  const fim = inicio + (linhas.length - 1) * tamanho * 1.05;
  return [
    clube &&
      `<rect x="${x - ESCUDO.largura / 2}" y="154" width="${ESCUDO.largura}" height="${ESCUDO.altura}" ` +
        `rx="${ESCUDO.canto}" fill="${CORES.trilho}" stroke="${CORES.borda}" stroke-width="3"/>` +
        texto(iniciais(clube.nome), x, 251, { tamanho: 58, cor: "tinta", fonte: "Anton" }),
    ...linhas.map((linha, indice) =>
      texto(linha, x, inicio + indice * tamanho * 1.05, { tamanho, cor: "tinta", peso: 700 }),
    ),
    clube && texto(clube.uf, x, fim + 42, { tamanho: 30, cor: "tinta-suave" }),
  ]
    .filter(Boolean)
    .join("");
};

/** A imagem inteira. O mesmo jogo, na mesma situação, dá sempre o mesmo texto. */
export const imagemDaPartida = (partida: Partida, acervo: Acervo): string => {
  const placar = placarFinal(partida);
  const penaltis = placar && penaltisFinais(partida);
  const local = onde(partida, acervo) ?? "Local a definir";
  const centro = placar ?? (partida.situacao === "wo" ? "W.O." : "×");
  const situacao = placar && (partida.situacao === "wo" ? "W.O." : "Encerrado");
  const data = quando(partida);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}">`,
    `<title>${escaparHtml(nomeDaPartida(partida, acervo))}</title>`,
    `<rect width="${LARGURA}" height="${ALTURA}" fill="${CORES.superficie}"/>`,
    `<rect width="${LARGURA}" height="96" fill="${CORES.destaque}"/>`,
    texto(NOME_DO_SITE.toUpperCase(), 60, 66, { tamanho: 46, cor: "sobre-destaque", fonte: "Anton", ancora: "start" }),
    texto(lugarNoTorneio(partida), LARGURA - 60, 63, { tamanho: 38, cor: "sobre-destaque", peso: 700, ancora: "end" }),
    lado(partida.mandante, 235, acervo),
    lado(partida.visitante, LARGURA - 235, acervo),
    texto(centro, LARGURA / 2, 340, { tamanho: placar && placar.length > 5 ? 96 : 120, cor: "tinta", fonte: "Anton" }),
    situacao && texto(situacao, LARGURA / 2, 180, { tamanho: 32, cor: "tinta-suave", peso: 700 }),
    penaltis && texto(penaltis, LARGURA / 2, 400, { tamanho: 34, cor: "tinta-suave", peso: 700 }),
    `<rect y="492" width="${LARGURA}" height="138" fill="${CORES.fundo}"/>`,
    `<rect y="492" width="${LARGURA}" height="3" fill="${CORES.borda}"/>`,
    texto(data.charAt(0).toUpperCase() + data.slice(1), LARGURA / 2, 548, { tamanho: 40, cor: "tinta", peso: 700 }),
    texto(local, LARGURA / 2, 600, {
      tamanho: tamanhoQueCabe([local], LARGURA_DO_RODAPE, 34),
      cor: "tinta-suave",
    }),
    "</svg>",
  ]
    .filter(Boolean)
    .join("");
};
