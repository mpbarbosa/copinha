/** O fim do torneio: quem ganhou a final e como chegou lá. */

import { jogosDoClube } from "@/agenda-core";
import { idDoMataMata, vencedorDe } from "@/chave-core";
import type { Partida } from "@/src/types";

export const FINAL = idDoMataMata(63);

export interface Desfecho {
  final: Partida;
  campeao: string;
  vice: string;
}

/** Nulo até a final ter vencedor certo; num empate, isso inclui os pênaltis. */
export const desfechoDoTorneio = (partidas: Partida[]): Desfecho | null => {
  const final = partidas.find(({ id }) => id === FINAL);
  const campeao = final && vencedorDe(final);
  if (!campeao || final.mandante.tipo !== "clube" || final.visitante.tipo !== "clube") return null;
  const vice = final.mandante.clube === campeao ? final.visitante.clube : final.mandante.clube;
  return { final, campeao, vice };
};

export interface Retrospecto {
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  /** Quantos dos empates o clube venceu nos pênaltis. */
  nosPenaltis: number;
}

/** Só jogos terminados e com placar. Decisão por pênaltis é empate, como nas estatísticas oficiais. */
export const retrospectoDoClube = (partidas: Partida[], clube: string): Retrospecto => {
  const total: Retrospecto = {
    jogos: 0,
    vitorias: 0,
    empates: 0,
    derrotas: 0,
    golsPro: 0,
    golsContra: 0,
    nosPenaltis: 0,
  };
  for (const partida of jogosDoClube(partidas, clube)) {
    const { mandante, situacao, gols } = partida;
    if (!gols || (situacao !== "encerrado" && situacao !== "wo")) continue;
    const daCasa = mandante.tipo === "clube" && mandante.clube === clube;
    const [pro, contra] = daCasa ? gols : [gols[1], gols[0]];
    total.jogos++;
    total.golsPro += pro;
    total.golsContra += contra;
    if (pro > contra) total.vitorias++;
    else if (pro < contra) total.derrotas++;
    else {
      total.empates++;
      if (partida.fase !== "grupos" && vencedorDe(partida) === clube) total.nosPenaltis++;
    }
  }
  return total;
};
