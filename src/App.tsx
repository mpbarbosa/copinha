import { CLUBES } from "@/src/data/clubes";
import { GRUPOS, PARTIDAS } from "@/src/data/tabela";

/** Página provisória: prova que dados e build funcionam. As telas vêm na Etapa 1. */
export const App = () => (
  <main className="mx-auto max-w-5xl p-4">
    <h1 className="text-2xl font-bold">Copinha 2027</h1>
    <p>
      {CLUBES.length} clubes, {GRUPOS.length} grupos e {PARTIDAS.length} jogos na 1ª fase. Site em
      construção.
    </p>
  </main>
);
