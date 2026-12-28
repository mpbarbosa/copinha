import { useId, useState, type ReactNode } from "react";

import { classificarGrupo, type Linha } from "@/classificacao-core";
import { Escudo } from "@/src/components/Escudo";
import { CORES_DA_LINHA } from "@/src/components/MarcaDePosicao";
import { CLASSE_DE_LINK } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas, useSorteios } from "@/src/partidas";
import type { Clube, Grupo } from "@/src/types";
import { useMeuTime } from "@/src/useMeuTime";

interface Coluna {
  sigla: string;
  nome: string;
  valor: (linha: Linha) => number | string;
  /** No celular, só aparece com a tabela completa. */
  extra?: boolean;
}

export const comSinal = (saldo: number): string =>
  saldo > 0 ? `+${saldo}` : saldo < 0 ? `−${-saldo}` : "0";

const COLUNAS: Coluna[] = [
  { sigla: "P", nome: "Pontos", valor: ({ pontos }) => pontos },
  { sigla: "J", nome: "Jogos", valor: ({ jogos }) => jogos },
  { sigla: "V", nome: "Vitórias", valor: ({ vitorias }) => vitorias },
  { sigla: "E", nome: "Empates", valor: ({ empates }) => empates, extra: true },
  { sigla: "D", nome: "Derrotas", valor: ({ derrotas }) => derrotas, extra: true },
  { sigla: "GP", nome: "Gols pró", valor: ({ golsPro }) => golsPro, extra: true },
  { sigla: "GC", nome: "Gols contra", valor: ({ golsContra }) => golsContra, extra: true },
  { sigla: "SG", nome: "Saldo de gols", valor: ({ saldo }) => comSinal(saldo) },
];

/** Os cartões só são lançados quando decidem um empate; sem eles, a coluna não aparece. */
const COLUNAS_DE_CARTOES: Coluna[] = [
  { sigla: "CV", nome: "Cartões vermelhos", valor: ({ vermelhos }) => vermelhos ?? "–", extra: true },
  { sigla: "CA", nome: "Cartões amarelos", valor: ({ amarelos }) => amarelos ?? "–", extra: true },
];

const clubePorId = (id: string): Clube => ACERVO.clubes.find((clube) => clube.id === id)!;

const Destino = ({ linha }: { linha: Linha }) => {
  // Com empate pendente fora da zona de corte, o destino já é certo e vale mais que a pendência.
  if (linha.situacao === "classificado") return <span className="text-destaque">Classificado</span>;
  if (linha.situacao === "eliminado") return <span>Eliminado</span>;
  if (linha.pendencia) return <span className="text-alerta">Desempate pendente</span>;
  return null;
};

const enumerar = (nomes: string[]): string =>
  new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(nomes);

/** Uma frase por empate que o grupo terminado não conseguiu desfazer. */
const pendencias = (linhas: Linha[]): string[] =>
  [...new Set(linhas.filter(({ pendencia }) => pendencia).map(({ posicao }) => posicao))].map(
    (posicao) => {
      const empatados = linhas.filter((linha) => linha.posicao === posicao);
      const nomes = enumerar(empatados.map(({ clube }) => clubePorId(clube).nome));
      return empatados[0]!.pendencia === "cartoes"
        ? `A ordem entre ${nomes} depende dos cartões, que ainda não temos.`
        : `A ordem entre ${nomes} depende de sorteio da FPF.`;
    },
  );

export const TabelaDoGrupo = ({ grupo }: { grupo: Grupo }) => {
  const id = useId();
  const [completa, setCompleta] = useState(false);
  const { meuTime } = useMeuTime();
  const partidas = usePartidas();
  const linhas = classificarGrupo(grupo, partidas, useSorteios()[grupo.numero]);

  const comecou = linhas.some(({ jogos }) => jogos > 0);
  const comCartoes = linhas.some(({ jogos, vermelhos }) => jogos > 0 && vermelhos !== null);
  const colunas = comCartoes ? [...COLUNAS, ...COLUNAS_DE_CARTOES] : COLUNAS;
  const doGrupo = partidas.filter((partida) => partida.grupo === grupo.numero);
  const visibilidade = (coluna: Coluna) =>
    coluna.extra && !completa ? "hidden md:table-cell" : "";

  const observacoes: ReactNode[] = [
    ...pendencias(linhas),
    ...(doGrupo.some(({ situacao }) => situacao === "ao-vivo")
      ? ["Jogos em andamento só entram na conta quando terminam."]
      : []),
    ...(doGrupo.some(({ situacao, gols }) => situacao === "wo" && !gols)
      ? ["Há um W.O. sem placar informado pela FPF, que ainda não entrou na conta."]
      : []),
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-borda bg-superficie shadow-sm">
      <div
        role="region"
        aria-label={`Classificação do grupo ${grupo.numero}`}
        tabIndex={0}
        className="overflow-x-auto"
      >
        <table id={id} className="w-full border-collapse">
          <thead className="bg-trilho font-dados text-xs text-tinta-suave">
            <tr>
              <th scope="col" className="py-2 pl-3 pr-1 text-left font-normal">
                <abbr title="Posição" className="no-underline">
                  #
                </abbr>
              </th>
              <th scope="col" className="px-1 py-2 text-left font-normal">
                Clube
              </th>
              {colunas.map((coluna) => (
                <th
                  key={coluna.sigla}
                  scope="col"
                  className={`w-9 px-1 py-2 text-center font-normal last:pr-3 md:w-14 ${visibilidade(coluna)}`}
                >
                  <abbr title={coluna.nome} className="no-underline">
                    {coluna.sigla}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => {
              const clube = clubePorId(linha.clube);
              return (
                <tr
                  key={clube.id}
                  className={`border-t border-t-borda ${CORES_DA_LINHA[linha.situacao]} ${
                    clube.id === meuTime?.id ? "font-bold" : ""
                  }`}
                >
                  <td className="w-8 pl-3 pr-1 font-titulo text-lg">
                    {comecou ? `${linha.posicao}º` : "–"}
                  </td>
                  <th scope="row" className="min-w-36 px-1 text-left font-[inherit]">
                    <Link
                      para={{ secao: "clube", id: clube.id }}
                      className="flex min-h-14 items-center gap-2 py-1.5 hover:text-destaque"
                    >
                      <Escudo clube={clube} />
                      <span className="min-w-0">
                        <span className="block font-semibold leading-tight">{clube.nome}</span>
                        <span className="flex flex-wrap gap-x-2 font-dados text-[11px] text-tinta-suave">
                          <span>{clube.uf}</span>
                          <Destino linha={linha} />
                        </span>
                      </span>
                    </Link>
                  </th>
                  {colunas.map((coluna) => (
                    <td
                      key={coluna.sigla}
                      className={`px-1 text-center font-dados text-sm last:pr-3 ${
                        coluna.sigla === "P" ? "font-bold" : ""
                      } ${visibilidade(coluna)}`}
                    >
                      {coluna.valor(linha)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-borda px-4 py-2 text-sm text-tinta-suave">
        {observacoes.map((observacao, indice) => (
          <p key={indice} className="mb-1 text-tinta">
            {observacao}
          </p>
        ))}
        <p>
          Os dois primeiros se classificam. Desempate, nesta ordem: vitórias, saldo, gols pró,
          menos cartões vermelhos, menos amarelos, confronto direto entre dois clubes e sorteio.
        </p>
        <button
          type="button"
          aria-expanded={completa}
          aria-controls={id}
          onClick={() => setCompleta(!completa)}
          className={`${CLASSE_DE_LINK} cursor-pointer md:hidden`}
        >
          {completa ? "Mostrar menos colunas" : "Mostrar todas as colunas"}
        </button>
      </div>
    </div>
  );
};
