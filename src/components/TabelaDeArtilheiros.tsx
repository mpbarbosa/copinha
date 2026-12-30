import type { comPosicao } from "@/artilharia-core";
import { Escudo } from "@/src/components/Escudo";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import type { Artilheiro } from "@/src/types";
import { useMeuTime } from "@/src/useMeuTime";

export type ArtilheiroComPosicao = ReturnType<typeof comPosicao<Artilheiro>>[number];

export const TabelaDeArtilheiros = ({ artilheiros }: { artilheiros: ArtilheiroComPosicao[] }) => {
  const { meuTime } = useMeuTime();
  return (
    <table className="w-full border-collapse">
      <thead className="font-dados text-[11px] uppercase tracking-wider text-tinta-suave">
        <tr className="border-b border-borda">
          <th scope="col" className="w-10 py-2 text-left font-normal">
            <abbr title="Posição" className="no-underline">
              Pos.
            </abbr>
          </th>
          <th scope="col" className="py-2 text-left font-normal">
            Atleta e clube
          </th>
          <th scope="col" className="w-14 py-2 text-right font-normal">
            Gols
          </th>
        </tr>
      </thead>
      <tbody>
        {artilheiros.map(({ nome, clube: id, gols, penaltis, posicao }, indice) => {
          const clube = ACERVO.clubes.find((item) => item.id === id)!;
          return (
            <tr
              // Dois atletas do mesmo clube podem ter o mesmo nome curto.
              key={`${id} ${nome} ${indice}`}
              className={`border-b border-borda last:border-b-0 ${
                id === meuTime?.id ? "bg-destaque/10" : ""
              }`}
            >
              <td className="pl-1 font-dados text-sm text-tinta-suave">{posicao}º</td>
              <th scope="row" className="text-left font-normal">
                <Link
                  para={{ secao: "clube", id }}
                  className="flex min-h-14 items-center gap-3 py-1.5 hover:text-destaque"
                >
                  <Escudo clube={clube} />
                  <span className="min-w-0 leading-tight">
                    <span className="block font-semibold">{nome}</span>
                    <span className="block text-sm text-tinta-suave">
                      {clube.nome} ({clube.uf})
                    </span>
                  </span>
                </Link>
              </th>
              <td className="pr-1 text-right">
                <span className="block font-titulo text-xl leading-none">{gols}</span>
                {penaltis > 0 && (
                  <span className="font-dados text-[11px] text-tinta-suave">
                    {penaltis} <abbr title="de pênalti" className="no-underline">pên.</abbr>
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
