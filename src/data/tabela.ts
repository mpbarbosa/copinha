import { montarTabela } from "@/tabela-core";
import { CLUBES } from "@/src/data/clubes";
import { SEDES } from "@/src/data/sedes";
import bruta from "@/src/data/tabela-fpf.json";

/** Dia em que a FPF gerou o PDF de onde esta tabela saiu. */
export const TABELA_ATUALIZADA_EM = "2026-12-15T22:20:47.000Z";

export const { grupos: GRUPOS, partidas: PARTIDAS } = montarTabela(bruta, CLUBES, SEDES);
