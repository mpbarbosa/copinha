import { useMemo } from "react";

import { classificarGrupo, type Linha } from "@/classificacao-core";
import { ACERVO } from "@/src/data/acervo";
import { usePartidas, useSorteios } from "@/src/partidas";

/** A tabela de cada grupo, pelo número dele. */
export const useClassificacoes = (): Map<number, Linha[]> => {
  const partidas = usePartidas();
  const sorteios = useSorteios();
  return useMemo(
    () =>
      new Map(
        ACERVO.grupos.map((grupo) => [
          grupo.numero,
          classificarGrupo(grupo, partidas, sorteios[grupo.numero]),
        ]),
      ),
    [partidas, sorteios],
  );
};
