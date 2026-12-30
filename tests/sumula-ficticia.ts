/** Monta um PDF como o da súmula da FPF, com atletas inventados. */

import { deflateSync } from "node:zlib";

export interface GolFicticio {
  equipe: string;
  camisa: number;
  /** Como na lista de gols: "Fulano de Tal - (Fulano)". */
  jogador: string;
  tipo?: "NR" | "PN" | "FT" | "CT";
}

export interface SumulaFicticia {
  numero: number;
  data: string;
  equipes: [string, string];
  resultado: string;
  /** Camisa e nome completo, de cada lado. */
  relacao?: [[number, string][], [number, string][]];
  gols: GolFicticio[];
}

type Celula = [x: number, texto: string];

const escapar = (texto: string): string => texto.replace(/[\\()]/g, (sinal) => `\\${sinal}`);

const trecho = (linhas: Celula[][]): Buffer =>
  Buffer.from(
    linhas
      .flatMap((celulas, i) =>
        // Fora de ordem de propósito: o que vale é a posição.
        [...celulas]
          .reverse()
          .map(([x, texto]) => `BT\n1 0 0 1 ${x} ${800 - 14 * i} Tm\n/F1 8 Tf\n0 0 0 rg\n(${escapar(texto)})Tj\n0 g\nET`),
      )
      .join("\n"),
    "latin1",
  );

export const montarPdf = (paginas: Celula[][][], cortar = 0): Buffer => {
  const partes = [Buffer.from("%PDF-1.4\n")];
  for (const linhas of paginas) {
    const inteiro = deflateSync(trecho(linhas));
    const dados = inteiro.subarray(0, inteiro.length - cortar);
    partes.push(Buffer.from(`1 0 obj\n<</Length ${dados.length}/Filter/FlateDecode>>\nstream\n`));
    partes.push(dados, Buffer.from("\nendstream\nendobj\n"));
  }
  return Buffer.concat([...partes, Buffer.from("%%EOF")]);
};

export const sumulaFicticia = (
  { numero, data, equipes, resultado, relacao = [[], []], gols }: SumulaFicticia,
  cortar = 0,
): Buffer => {
  const [deA, deB] = relacao;
  const primeira: Celula[][] = [
    [[48, "Comissão Estadual de Arbitragem de Futebol - CEAF"], [450, `Jogo: ${numero} / 2027`]],
    [[48, "Jogo:"], [100, `${equipes[0]} X ${equipes[1]}`]],
    [[48, "Data:"], [100, data], [200, "Horário:"], [250, "16:00"]],
    [[48, "Resultado do 1º Tempo:"], [150, "9 X 9"], [300, "Resultado Final:"], [380, resultado]],
    ...Array.from({ length: Math.max(deA.length, deB.length) }, (_, i): Celula[] => [
      ...(deA[i] ? ([[48, String(deA[i][0])], [70, deA[i][1]], [200, "T"], [220, "A"], [240, "1/27"]] as Celula[]) : []),
      ...(deB[i] ? ([[300, String(deB[i][0])], [320, deB[i][1]], [450, "R"], [470, "A"], [490, "2/27"]] as Celula[]) : []),
    ]),
  ];
  const segunda: Celula[][] = [
    [[288, "Gols"]],
    [[48, "Equipe"], [200, "Nº"], [220, "Nome do Jogador"], [450, "Tipo"], [480, "Tempo"], [520, "1T/2T"]],
    ...gols.map(({ equipe, camisa, jogador, tipo = "NR" }): Celula[] => [
      [48, equipe], [200, String(camisa)], [220, jogador], [450, tipo], [480, "10:00"], [520, "1T"],
    ]),
    [[48, gols.length ? "NR = Normal | PN = Pênalti | CT = Contra | FT = Falta" : "NÃO HOUVE GOLS"]],
    [[288, "Advertências"]],
  ];
  return montarPdf([primeira, segunda], cortar);
};
