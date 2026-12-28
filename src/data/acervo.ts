import { CHAVE } from "@/chave-core";
import type { Acervo } from "@/route-core";
import { CLUBES } from "@/src/data/clubes";
import { SEDES } from "@/src/data/sedes";
import { GRUPOS, PARTIDAS } from "@/src/data/tabela";

export const ACERVO: Acervo = {
  clubes: CLUBES,
  grupos: GRUPOS,
  partidas: PARTIDAS,
  sedes: SEDES,
};

/** Com o mata-mata: o que o servidor e o lançamento usam. As telas ainda só conhecem os grupos. */
export const ACERVO_COMPLETO: Acervo = { ...ACERVO, partidas: [...PARTIDAS, ...CHAVE] };
