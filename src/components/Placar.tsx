import { placarOuHora } from "@/agenda-core";
import type { Partida } from "@/src/types";

/** O placar ou a hora, se já marcada, e, embaixo, a disputa de pênaltis. O tamanho do texto é de quem usa. */
export const Placar = ({ partida }: { partida: Partida }) => (
  <span className="block text-center">
    {partida.gols || partida.inicio ? placarOuHora(partida) : "×"}
    {partida.gols && partida.penaltis && (
      <span className="block font-dados text-[11px] font-bold leading-tight sm:text-xs tracking-normal text-tinta-suave">
        {/* Em telas estreitas, duas linhas: os nomes dos clubes precisam da largura. */}
        <span className="block sm:inline">pênaltis</span> {partida.penaltis.join(" × ")}
      </span>
    )}
  </span>
);
