import { clubeDaVaga, diaDe, horaDe } from "@/agenda-core";
import { caminhoDoClube, type Opcao } from "@/caminho-core";
import {
  diaCurto,
  diasReservados,
  fraseDeEliminacao,
  NOMES_DAS_FASES,
  nomeDaVaga,
  nomeDosGrupos,
} from "@/pagina-core";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeSituacao } from "@/src/components/Etiquetas";
import { FaixaDoCampeao } from "@/src/components/FaixaDoCampeao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas, useProvisorios, useSorteios } from "@/src/partidas";
import type { Clube, Grupo } from "@/src/types";

/** Acima disso, os nomes viram uma lista que ninguém lê, e os grupos de origem dizem mais. */
const MAXIMO_DE_NOMES = 4;

/** Com o estado, porque há clubes homônimos. */
const comEstado = ({ nome, uf }: Clube): string => `${nome} (${uf})`;
const nomeDoClube = (id: string): string =>
  comEstado(ACERVO.clubes.find((clube) => clube.id === id)!);

const alternativas = (nomes: string[]): string =>
  new Intl.ListFormat("pt-BR", { type: "disjunction" }).format(nomes);

const JogoPossivel = ({ opcao, clube, agora }: { opcao: Opcao; clube: Clube; agora: Date }) => {
  const { partida, posicao, ladoDoAdversario, candidatos, grupos } = opcao;
  const provisorios = useProvisorios()[partida.id] ?? {};
  const vaga = ladoDoAdversario && partida[ladoDoAdversario];
  const certo = vaga && clubeDaVaga(vaga, ACERVO);
  const provisorio = ladoDoAdversario && provisorios[ladoDoAdversario];
  const hoje = Object.values(provisorios).includes(clube.id);

  const adversario =
    vaga?.tipo === "grupo"
      ? nomeDaVaga(vaga, ACERVO)
      : candidatos && candidatos.length <= MAXIMO_DE_NOMES
        ? alternativas(candidatos.map(nomeDoClube))
        : `Quem vier dos ${nomeDosGrupos(grupos)}`;

  return (
    <Link
      para={{ secao: "partida", id: partida.id }}
      className="flex min-h-14 items-center gap-3 px-4 py-2 transition-colors hover:text-destaque"
    >
      {certo && <Escudo clube={certo} />}
      <span className="min-w-0 flex-1 leading-tight">
        {posicao && (
          <span className="block text-sm text-tinta-suave">
            Se for {posicao}º do grupo{hoje && ", a posição de hoje"}
          </span>
        )}
        <span className="block font-semibold">{adversario}</span>
        {provisorio && (
          <span className="block text-sm text-tinta-suave">
            Hoje seria {nomeDoClube(provisorio)}, provisório
          </span>
        )}
      </span>
      {partida.situacao !== "agendado" && <EtiquetaDeSituacao partida={partida} agora={agora} />}
    </Link>
  );
};

interface Props {
  clube: Clube;
  grupo: Grupo;
  agora: Date;
}

export const CaminhoAteAFinal = ({ clube, grupo, agora }: Props) => {
  const partidas = usePartidas();
  const caminho = caminhoDoClube(clube.id, grupo, partidas, useSorteios()[grupo.numero]);

  if (caminho.situacao === "campeao") return <FaixaDoCampeao />;
  if (caminho.situacao === "eliminado") return <p>{fraseDeEliminacao(caminho.fase)}</p>;

  return (
    <>
      <p className="mb-3 max-w-3xl text-tinta-suave">
        Os adversários possíveis em cada fase, se o clube seguir avançando.
      </p>
      <ol className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie shadow-sm">
        {caminho.passos.map(({ fase, opcoes }) => {
          const { inicio } = opcoes[0]!.partida;
          return (
            <li key={fase} className="sm:grid sm:grid-cols-[12rem_1fr]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 bg-trilho px-4 py-2 sm:flex-col sm:justify-center">
                <h3 className="font-semibold">{NOMES_DAS_FASES[fase]}</h3>
                <p className="font-dados text-xs text-tinta-suave">
                  {opcoes.length === 1 && inicio
                    ? `${diaCurto(diaDe(inicio))}, ${horaDe(inicio)}`
                    : diasReservados(fase)}
                </p>
              </div>
              <div className="divide-y divide-borda">
                {opcoes.map((opcao) => (
                  <JogoPossivel
                    key={opcao.partida.id}
                    opcao={opcao}
                    clube={clube}
                    agora={agora}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
};
