import { useState } from "react";

import { jogosDoGrupo } from "@/agenda-core";
import type { Linha } from "@/classificacao-core";
import { clubeCorresponde, textoCorresponde } from "@/clube-core";
import { CampoDeBusca } from "@/src/components/Campos";
import { Cartao } from "@/src/components/Cartao";
import { Escudo } from "@/src/components/Escudo";
import { CORES_DA_LINHA, MarcaDePosicao } from "@/src/components/MarcaDePosicao";
import { Pagina } from "@/src/components/Pagina";
import { comSinal } from "@/src/components/TabelaDoGrupo";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Clube, Partida } from "@/src/types";
import { useClassificacoes } from "@/src/useClassificacoes";
import { useMeuTime } from "@/src/useMeuTime";

const GRUPOS = ACERVO.grupos.map((grupo) => ({
  ...grupo,
  sede: ACERVO.sedes.find((sede) => sede.id === grupo.sede)!,
  clubes: grupo.clubes.map((id) => ACERVO.clubes.find((clube) => clube.id === id)!),
}));

const COLUNAS: { sigla: string; nome: string; valor: (linha: Linha) => number | string }[] = [
  { sigla: "P", nome: "Pontos", valor: ({ pontos }) => pontos },
  { sigla: "SG", nome: "Saldo de gols", valor: ({ saldo }) => comSinal(saldo) },
  { sigla: "J", nome: "Jogos", valor: ({ jogos }) => jogos },
  { sigla: "V", nome: "Vitórias", valor: ({ vitorias }) => vitorias },
];

const estadoDoGrupo = (jogos: Partida[]): string | null => {
  if (jogos.some(({ situacao }) => situacao === "ao-vivo")) return "Em andamento";
  const acabou = ({ situacao }: Partida) => situacao === "encerrado" || situacao === "wo";
  return jogos.every(acabou) ? "Encerrado" : null;
};

const Tabela = ({ linhas, clubes }: { linhas: Linha[]; clubes: Clube[] }) => {
  const comecou = linhas.some(({ jogos }) => jogos > 0);
  return (
    <table className="w-full border-collapse font-dados text-xs">
      <thead className="text-tinta-suave">
        <tr className="border-b border-borda">
          <th scope="col" className="w-7 py-1.5">
            <span className="sr-only">Posição</span>
          </th>
          <th scope="col" className="py-1.5 text-left font-normal uppercase tracking-wider">
            Clube
          </th>
          {COLUNAS.map(({ sigla, nome }) => (
            <th key={sigla} scope="col" className="w-8 px-1 py-1.5 text-right font-normal">
              <abbr title={nome} className="no-underline">
                {sigla}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((linha) => {
          const clube = clubes.find(({ id }) => id === linha.clube)!;
          return (
            <tr
              key={clube.id}
              className={`border-b border-b-borda last:border-b-0 ${CORES_DA_LINHA[linha.situacao]}`}
            >
              <td className="pl-1.5 text-tinta-suave">
                <MarcaDePosicao linha={linha} comecou={comecou} />
              </td>
              <th scope="row" className="text-left font-normal">
                <Link
                  para={{ secao: "clube", id: clube.id }}
                  className="flex min-h-11 items-center gap-2 py-1 font-texto text-sm hover:text-destaque"
                >
                  <Escudo clube={clube} />
                  <span className="min-w-0 font-semibold leading-tight">
                    {clube.nome}{" "}
                    <span className="font-dados text-[11px] font-normal text-tinta-suave">
                      {clube.uf}
                    </span>
                  </span>
                </Link>
              </th>
              {COLUNAS.map(({ sigla, valor }) => (
                <td
                  key={sigla}
                  className={`px-1 text-right ${
                    sigla === "P" ? "text-sm font-bold text-tinta" : "text-tinta-suave"
                  }`}
                >
                  {valor(linha)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

export const TelaGrupos = () => {
  const [busca, setBusca] = useState("");
  const { meuTime } = useMeuTime();
  const partidas = usePartidas();
  const classificacoes = useClassificacoes();

  const doMeuTime = GRUPOS.find((grupo) => grupo.clubes.some((clube) => clube.id === meuTime?.id));
  const emOrdem = doMeuTime
    ? [doMeuTime, ...GRUPOS.filter((grupo) => grupo !== doMeuTime)]
    : GRUPOS;
  const visiveis = emOrdem.filter(
    ({ numero, sede, clubes }) =>
      textoCorresponde(`Grupo ${numero} ${sede.cidade} ${sede.nome}`, busca) ||
      clubes.some((clube) => clubeCorresponde(clube, busca)),
  );

  return (
    <Pagina largura="larga" titulo="Grupos" descricao="Os dois primeiros de cada grupo avançam">
      <div className="max-w-md">
        <CampoDeBusca rotulo="Buscar por clube, cidade ou grupo" valor={busca} aoMudar={setBusca} />
      </div>
      <p role="status" className="mt-3 font-dados text-xs text-tinta-suave">
        {visiveis.length === 1 ? "1 grupo" : `${visiveis.length} grupos`}
      </p>

      <ul className="mt-3 grid gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
        {visiveis.map((grupo) => {
          const estado = estadoDoGrupo(jogosDoGrupo(partidas, grupo.numero));
          return (
            <li key={grupo.numero}>
              <Cartao>
                <h2 className="font-titulo text-lg uppercase tracking-wide">
                  <Link
                    para={{ secao: "grupo", numero: grupo.numero }}
                    className="flex min-h-11 items-center gap-2 hover:text-destaque"
                  >
                    Grupo {grupo.numero}
                    {estado && (
                      <span className="ml-auto rounded-full border border-borda bg-trilho px-2 py-1 font-dados text-[10px] font-bold leading-none tracking-wider text-tinta-suave">
                        {estado}
                      </span>
                    )}
                    <span aria-hidden="true" className={estado ? "" : "ml-auto"}>
                      ›
                    </span>
                  </Link>
                </h2>
                <p className="mb-2 font-dados text-[11px] uppercase tracking-wider text-tinta-suave">
                  {grupo === doMeuTime && <strong className="text-tinta">Meu time · </strong>}
                  {grupo.sede.cidade}
                  {grupo.sede.nome !== grupo.sede.cidade && ` (${grupo.sede.nome})`}
                </p>
                <Tabela linhas={classificacoes.get(grupo.numero)!} clubes={grupo.clubes} />
              </Cartao>
            </li>
          );
        })}
      </ul>
    </Pagina>
  );
};
