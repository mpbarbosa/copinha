/**
 * Leitura da súmula de um jogo, o PDF em que a FPF registra quem fez cada gol.
 *
 * O PDF é escrito sempre pelo mesmo programa: textos soltos, cada um com a sua posição, em
 * trechos comprimidos. Por isso basta o `zlib`, sem biblioteca de PDF. Se o formato mudar, a
 * soma dos gols deixa de bater com o placar da própria súmula, e ela é recusada.
 */

import { constants, inflateSync } from "node:zlib";

import { diaDe } from "@/agenda-core";
import { numeroDaSumula } from "@/artilharia-core";
import { palavras } from "@/clube-core";
import type { Clube, Partida } from "@/src/types";

export interface Autor {
  /** O time do atleta: 0 é o mandante da súmula. Num gol contra, o gol é do outro time. */
  lado: 0 | 1;
  nome: string;
  /** Como a súmula o chama. Às vezes é só o primeiro nome. */
  apelido: string | null;
  tipo: "normal" | "penalti" | "falta" | "contra";
}

export interface Sumula {
  numero: number;
  /** AAAA-MM-DD, no horário de Brasília. */
  dia: string;
  equipes: [string, string];
  gols: [number, number];
  autores: Autor[];
}

interface Texto {
  x: number;
  y: number;
  valor: string;
}

/** Os bytes 0x80 a 0x9f do WinAnsi, que o latin1 não conhece. */
const winAnsi = new TextDecoder("windows-1252");

const decodificar = (bruto: string): string => {
  const semEscape = bruto.replace(/\\([0-7]{1,3}|[\s\S])/g, (_tudo, codigo: string) =>
    /^[0-7]/.test(codigo) ? String.fromCharCode(Number.parseInt(codigo, 8) & 0xff) : codigo,
  );
  return winAnsi.decode(Buffer.from(semEscape, "latin1"));
};

/** Uma página com texto por item. O PDF traz os trechos na ordem das páginas. */
const paginasDoPdf = (pdf: Buffer): Texto[][] => {
  const cru = pdf.toString("latin1");
  if (!cru.startsWith("%PDF-")) throw new Error("não é um PDF");
  const paginas: Texto[][] = [];
  for (const trecho of cru.matchAll(/\/Length (\d+)\/Filter\/FlateDecode>>\s*stream\r?\n/g)) {
    const inicio = trecho.index + trecho[0].length;
    const conteudo = inflateSync(pdf.subarray(inicio, inicio + Number(trecho[1])), {
      // A FPF corta o fim de alguns trechos, depois do último texto.
      finishFlush: constants.Z_SYNC_FLUSH,
      maxOutputLength: 2_000_000,
    }).toString("latin1");
    const textos = [
      ...conteudo.matchAll(
        /1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm\s[^()]*\(((?:\\[\s\S]|[^\\()])*)\)\s*Tj/g,
      ),
    ].map(([, x, y, valor]) => ({
      x: Number(x),
      y: Number(y),
      valor: decodificar(valor!).replace(/\s+/g, " ").trim(),
    }));
    paginas.push(textos.filter(({ valor }) => valor !== ""));
  }
  return paginas;
};

/** De cima para baixo; as células de uma linha, da esquerda para a direita. */
const linhasDaPagina = (textos: Texto[]): Texto[][] => {
  const linhas: Texto[][] = [];
  for (const texto of [...textos].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const atual = linhas.at(-1);
    if (atual && Math.abs(atual[0]!.y - texto.y) < 2) atual.push(texto);
    else linhas.push([texto]);
  }
  return linhas.map((linha) => linha.sort((a, b) => a.x - b.x));
};

const TIPOS: Record<string, Autor["tipo"]> = {
  NR: "normal",
  PN: "penalti",
  FT: "falta",
  CT: "contra",
};

const achar = (linhas: string[], padrao: RegExp, oQue: string): RegExpMatchArray => {
  for (const linha of linhas) {
    const achado = linha.match(padrao);
    if (achado) return achado;
  }
  throw new Error(`sem ${oQue}`);
};

/** Lança erro quando falta algo ou quando os autores não somam o placar: nada é adivinhado. */
export const lerSumula = (pdf: Buffer): Sumula => {
  const linhas = paginasDoPdf(pdf).flatMap(linhasDaPagina);
  const corridas = linhas.map((linha) => linha.map(({ valor }) => valor).join(" "));

  const numero = Number(achar(corridas, /Jogo: (\d+) ?\/ ?\d{4}/, "número")[1]);
  const [, equipeA, equipeB] = achar(corridas, /^Jogo: (.+?) X (.+)$/, "equipes");
  const [, dia, mes, ano] = achar(corridas, /Data: (\d\d)\/(\d\d)\/(\d{4})/, "data");
  const placar = achar(corridas, /Resultado Final: ?(\d+) ?X ?(\d+)/, "resultado");
  const gols: [number, number] = [Number(placar[1]), Number(placar[2])];
  const equipes: [string, string] = [equipeA!.trim(), equipeB!.trim()];

  // Duas relações lado a lado: número, nome, titular ou reserva, vínculo e registro.
  const relacao = new Map<string, string>();
  for (const linha of linhas)
    linha.forEach(({ valor }, i) => {
      const [nome, papel, vinculo, registro] = linha.slice(i + 1).map((celula) => celula.valor);
      if (!/^\d{1,2}$/.test(valor) || !/^[TR]$/.test(papel ?? "")) return;
      if (!/^[PA]$/.test(vinculo ?? "") || !/^\d+\/\d+$/.test(registro ?? "")) return;
      relacao.set(`${i === 0 ? 0 : 1} ${valor}`, nome!);
    });

  const inicio = corridas.indexOf("Gols");
  if (inicio < 0) throw new Error("sem a lista de gols");
  const fim = corridas.findIndex((linha, i) => i > inicio && /^(NR = |NÃO HOUVE|Advert)/.test(linha));
  const autores = linhas.slice(inicio + 1, fim < 0 ? undefined : fim).flatMap((linha): Autor[] => {
    const [equipe, camisa, jogador, sigla] = linha.map(({ valor }) => valor);
    const tipo = TIPOS[sigla ?? ""];
    if (!tipo) return [];
    const lado = equipes.findIndex((nome) => nome.startsWith(equipe!.replace(/\.+$/, "")));
    if (lado !== 0 && lado !== 1) throw new Error(`gol de equipe desconhecida: ${equipe}`);
    const [, escrito, apelido] = jogador!.match(/^(.*?)(?: - \((.+)\))?$/)!;
    // Na lista de gols o nome comprido vem cortado; na relação, inteiro.
    const nome = relacao.get(`${lado} ${camisa}`) ?? escrito!;
    return [{ lado, nome, apelido: apelido?.trim() ?? null, tipo }];
  });

  const soma: [number, number] = [0, 0];
  for (const { lado, tipo } of autores) soma[tipo === "contra" ? 1 - lado : lado]! += 1;
  if (soma[0] !== gols[0] || soma[1] !== gols[1])
    throw new Error(`os autores somam ${soma.join(" x ")}, e o resultado é ${gols.join(" x ")}`);
  return { numero, dia: `${ano}-${mes}-${dia}`, equipes, gols, autores };
};

const GENERICAS = new Set(
  "ac ad ca cr ec fc sc se saf clube futebol esporte esportivo esportiva associacao de do da dos sa sub".split(" "),
);

const significativas = (nome: string): Set<string> =>
  new Set(palavras(nome).filter((palavra) => !GENERICAS.has(palavra)));

const semelhanca = (equipe: string, { nome, uf, nomeFpf }: Clube): number => {
  const doClube = significativas(`${nome} ${uf} ${nomeFpf}`);
  return [...significativas(equipe)].filter((palavra) => doClube.has(palavra)).length;
};

/**
 * Os clubes da súmula, na ordem dela. O número já diz qual é a partida; o dia e os nomes só
 * confirmam. A FPF escreve os nomes de outro jeito na súmula, então compara palavras.
 */
export const clubesDaSumula = (
  sumula: Pick<Sumula, "numero" | "dia" | "equipes">,
  partida: Partida,
  clubes: Clube[],
): [string, string] | string => {
  if (sumula.numero !== numeroDaSumula(partida)) return `a súmula é do jogo ${sumula.numero}`;
  if (partida.inicio && diaDe(partida.inicio) !== sumula.dia) return `a súmula é de ${sumula.dia}`;
  const { mandante, visitante } = partida;
  if (mandante.tipo !== "clube" || visitante.tipo !== "clube") return "clubes ainda indefinidos";
  const [a, b] = [mandante, visitante].map((vaga) => clubes.find(({ id }) => id === vaga.clube)!);
  const [x, y] = sumula.equipes;
  const direta = semelhanca(x, a!) + semelhanca(y, b!);
  const trocada = semelhanca(x, b!) + semelhanca(y, a!);
  if (direta + trocada === 0) return `os clubes da súmula são ${x} e ${y}`;
  // A súmula segue a ordem da tabela; em 2026 foi assim em todos os jogos conferidos.
  return trocada > direta ? [b!.id, a!.id] : [a!.id, b!.id];
};
