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
