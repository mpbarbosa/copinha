/** Até onde um clube chegou: o grupo e, depois dele, o mata-mata. */

import { jogosDoClube } from "@/agenda-core";
import { vencedorDe } from "@/chave-core";
import type { Linha } from "@/classificacao-core";
import { NOMES_DAS_FASES } from "@/pagina-core";
import type { Fase, Partida } from "@/src/types";

export interface Campanha {
  texto: string;
  tom: "segue" | "eliminado" | "campeao";
}

const naFase = (fase: Fase): string =>
  `${fase === "oitavas" || fase === "quartas" ? "nas" : "na"} ${NOMES_DAS_FASES[fase].toLowerCase()}`;

/** Nulo enquanto o clube disputa vaga no grupo: nada está decidido. */
export const campanhaDoClube = (
  clube: string,
  situacaoNoGrupo: Linha["situacao"],
  partidas: Partida[],
): Campanha | null => {
  const jogos = jogosDoClube(partidas, clube).filter(({ fase }) => fase !== "grupos");
  const final = jogos.find(({ fase }) => fase === "final");
  if (final && vencedorDe(final) === clube) return { texto: "Campeão", tom: "campeao" };

  const derrota = jogos.find((jogo) => ![null, clube].includes(vencedorDe(jogo)));
  if (derrota) {
    const texto = derrota === final ? "Vice-campeão" : `Eliminado ${naFase(derrota.fase)}`;
    return { texto, tom: "eliminado" };
  }
  if (situacaoNoGrupo === "eliminado")
    return { texto: `Eliminado ${naFase("grupos")}`, tom: "eliminado" };

  // O jogo da fase seguinte já traz o clube assim que ele vence a anterior.
  const ordem = Object.keys(NOMES_DAS_FASES);
  const atual = jogos.map(({ fase }) => fase).sort((a, b) => ordem.indexOf(b) - ordem.indexOf(a))[0];
  if (atual) return { texto: `Classificado: está ${naFase(atual)}`, tom: "segue" };
  return situacaoNoGrupo === "classificado" ? { texto: "Classificado", tom: "segue" } : null;
};
