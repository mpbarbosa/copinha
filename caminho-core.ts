/**
 * O caminho de um clube até a final: os jogos que ele ainda pode fazer no mata-mata e quem
 * pode estar do outro lado. Só afirma o que a chave garante; nada aqui é previsão.
 */

import { CHAVE, proximaNaChave, vencedorDe } from "@/chave-core";
import { classificarGrupo } from "@/classificacao-core";
import type { Fase, Grupo, Partida, Vaga } from "@/src/types";

type Lado = "mandante" | "visitante";

export interface Opcao {
  partida: Partida;
  /** A posição no grupo que leva a este jogo. Nula quando o clube já está garantido nele. */
  posicao: 1 | 2 | null;
  /** O outro lado do jogo. Nulo se o clube ainda pode chegar por qualquer um dos dois. */
  ladoDoAdversario: Lado | null;
  /** Todos os adversários possíveis. Nulo enquanto algum depende de grupo em aberto. */
  candidatos: string[] | null;
  /** O primeiro e o último dos grupos de onde o adversário sai. */
  grupos: [number, number];
}

export interface Passo {
  fase: Fase;
  /** Duas só na 2ª fase, enquanto o clube pode ser 1º ou 2º do grupo. */
  opcoes: Opcao[];
}

export type Caminho =
  | { situacao: "possivel"; passos: Passo[] }
  | { situacao: "eliminado"; fase: Fase }
  | { situacao: "campeao" };

const LADOS: readonly Lado[] = ["mandante", "visitante"];

const acharPartida = (partidas: readonly Partida[], id: string): Partida =>
  partidas.find((partida) => partida.id === id)!;

const ocupa = (vaga: Vaga, clube: string): boolean => vaga.tipo === "clube" && vaga.clube === clube;

const candidatosDe = (vaga: Vaga, partidas: Partida[]): string[] | null => {
  if (vaga.tipo === "clube") return [vaga.clube];
  if (vaga.tipo === "grupo") return null;
  const { mandante, visitante } = acharPartida(partidas, vaga.partida);
  const [a, b] = [candidatosDe(mandante, partidas), candidatosDe(visitante, partidas)];
  return a && b && [...a, ...b];
};

/** Pela chave original, em que nenhuma vaga foi trocada por um clube. */
const gruposDe = (vaga: Vaga): number[] => {
  if (vaga.tipo === "grupo") return [vaga.grupo];
  if (vaga.tipo === "clube") return [];
  const { mandante, visitante } = acharPartida(CHAVE, vaga.partida);
  return [...gruposDe(mandante), ...gruposDe(visitante)];
};

/** `partidas` vem com a chave já resolvida, como a API a entrega. */
export const caminhoDoClube = (
  clube: string,
  grupo: Grupo,
  partidas: Partida[],
  sorteio: string[] = [],
): Caminho => {
  const montar = (
    id: string,
    posicao: Opcao["posicao"],
    meuLado: Lado | undefined,
  ): Opcao => {
    const partida = acharPartida(partidas, id);
    const original = acharPartida(CHAVE, id);
    const ladoDoAdversario: Lado | null = meuLado ? (meuLado === "mandante" ? "visitante" : "mandante") : null;
    const grupos = (ladoDoAdversario ? [ladoDoAdversario] : LADOS).flatMap((lado) =>
      gruposDe(original[lado]),
    );
    return {
      partida,
      posicao,
      ladoDoAdversario,
      candidatos: ladoDoAdversario && candidatosDe(partida[ladoDoAdversario], partidas),
      grupos: [Math.min(...grupos), Math.max(...grupos)],
    };
  };

  const noMataMata = CHAVE.map(({ id }) => acharPartida(partidas, id)).filter((partida) =>
    LADOS.some((lado) => ocupa(partida[lado], clube)),
  );
  const ultima = noMataMata.at(-1);

  let opcoes: Opcao[];
  if (ultima) {
    const vencedor = vencedorDe(ultima);
    if (vencedor === clube && ultima.fase === "final") return { situacao: "campeao" };
    if (vencedor && vencedor !== clube) return { situacao: "eliminado", fase: ultima.fase };
    opcoes = [montar(ultima.id, null, LADOS.find((lado) => ocupa(ultima[lado], clube)))];
  } else {
    const linha = classificarGrupo(grupo, partidas, sorteio).find((item) => item.clube === clube)!;
    if (linha.situacao === "eliminado") return { situacao: "eliminado", fase: "grupos" };
    opcoes = ([1, 2] as const)
      .filter((posicao) => linha.melhorPosicao <= posicao && posicao <= linha.piorPosicao)
      .map((posicao) => {
        const lado = posicao === 1 ? "mandante" : "visitante";
        const { id } = CHAVE.find((partida) => {
          const vaga = partida[lado];
          return vaga.tipo === "grupo" && vaga.grupo === grupo.numero && vaga.posicao === posicao;
        })!;
        return montar(id, posicao, lado);
      });
  }

  const passos: Passo[] = [];
  while (opcoes.length > 0) {
    passos.push({ fase: opcoes[0]!.partida.fase, opcoes });
    const origens = opcoes.map(({ partida }) => partida.id);
    // As duas opções da 2ª fase se enfrentam na 3ª: dali em diante o caminho é um só.
    const proxima = proximaNaChave(origens[0]!);
    if (!proxima) break;
    const original = acharPartida(CHAVE, proxima);
    const lado =
      origens.length === 1
        ? LADOS.find((item) => {
            const vaga = original[item];
            return vaga.tipo === "vencedor" && vaga.partida === origens[0];
          })
        : undefined;
    opcoes = [montar(proxima, null, lado)];
  }
  return { situacao: "possivel", passos };
};
