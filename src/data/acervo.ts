import { CHAVE } from "@/chave-core";
import type { Acervo } from "@/route-core";
import { CLUBES } from "@/src/data/clubes";
import { SEDES } from "@/src/data/sedes";
import { GRUPOS, PARTIDAS } from "@/src/data/tabela";

/** Os dados embutidos: a tabela da FPF e a chave, ainda sem placares. */
export const ACERVO: Acervo = {
  clubes: CLUBES,
  grupos: GRUPOS,
  partidas: [...PARTIDAS, ...CHAVE],
  sedes: SEDES,
};
