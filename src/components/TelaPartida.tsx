import {
  clubeDaVaga,
  diaDe,
  diaPorExtenso,
  horaDe,
  jogosDoGrupo,
} from "@/agenda-core";
import { proximaNaChave, vistaDaPartida } from "@/chave-core";
import { diasReservados, lugarNoTorneio, nomeDaPartida, nomeDaVaga } from "@/pagina-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeCanal, EtiquetaDeSituacao } from "@/src/components/Etiquetas";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Placar } from "@/src/components/Placar";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas, useProvisorios } from "@/src/partidas";
import type { Clube, Partida } from "@/src/types";
import { useAgora } from "@/src/useAgora";

const Lado = ({ partida, lado }: { partida: Partida; lado: "mandante" | "visitante" }) => {
  const idProvisorio = useProvisorios()[partida.id]?.[lado];
  const vaga = partida[lado];
  const clube = clubeDaVaga(vaga, ACERVO);
  const provisorio = ACERVO.clubes.find(({ id }) => id === idProvisorio);
  if (clube) return <ClubeDoLado clube={clube} />;
  return (
    <div className="text-center">
      <p className="font-semibold">{nomeDaVaga(vaga, ACERVO)}</p>
      {provisorio && (
        <p className="mt-1 text-sm text-tinta-suave">Hoje seria {provisorio.nome} (provisório)</p>
      )}
    </div>
  );
};

const ClubeDoLado = ({ clube }: { clube: Clube }) => (
  <Link
    para={{ secao: "clube", id: clube.id }}
    className="flex min-w-0 flex-col items-center gap-2 rounded-lg text-center hover:text-destaque"
  >
    <Escudo clube={clube} grande />
    <span className="font-titulo text-lg uppercase leading-tight md:text-2xl">{clube.nome}</span>
    <span className="font-dados text-xs text-tinta-suave">{clube.uf}</span>
  </Link>
);

export const TelaPartida = ({ partida }: { partida: Partida }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const { grupo } = partida;
  const sede = ACERVO.sedes.find((item) => item.id === partida.sede);
  const doGrupo = grupo ? jogosDoGrupo(partidas, grupo) : [];

  const original = ACERVO.partidas.find(({ id }) => id === partida.id)!;
  const vagas = [original.mandante, original.visitante];
  const origens = partidas.filter(({ id }) =>
    vagas.some((vaga) => vaga.tipo === "vencedor" && vaga.partida === id),
  );
  const gruposDeOrigem = vagas.flatMap((vaga) => (vaga.tipo === "grupo" ? [vaga.grupo] : []));
  const proxima = partidas.find(({ id }) => id === proximaNaChave(partida.id));

  return (
    <div className="mx-auto mt-6 max-w-5xl px-4 md:mt-8">
      {/* O placar já mostra os nomes; o título fica para leitores de tela. */}
      <h1 className="sr-only">{nomeDaPartida(partida, ACERVO)}</h1>

      {partida.desatualizada && (
        <div className="mb-3">
          <AvisoDePlacar partidas={[partida]} agora={agora} />
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-borda bg-superficie shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borda bg-trilho px-4 py-2">
          {grupo ? (
            <Link para={{ secao: "grupo", numero: grupo }} className={CLASSE_DE_LINK}>
              Grupo {grupo}
            </Link>
          ) : (
            <Link
              para={{ secao: "mata-mata", vista: vistaDaPartida(partida.id) }}
              className={CLASSE_DE_LINK}
            >
              {lugarNoTorneio(partida)}
            </Link>
          )}
          <EtiquetaDeSituacao partida={partida} agora={agora} />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-8">
          <Lado partida={partida} lado="mandante" />
          <p className="font-titulo text-3xl tracking-wide md:text-5xl">
            <Placar partida={partida} />
          </p>
          <Lado partida={partida} lado="visitante" />
        </div>
        <dl className="grid gap-4 border-t border-borda p-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-tinta-suave">Data</dt>
            <dd className="font-semibold">
              {partida.inicio
                ? `${diaPorExtenso(diaDe(partida.inicio))}, ${horaDe(partida.inicio)}`
                : `${diasReservados(partida.fase)}${partida.situacao === "agendado" ? ", horário a definir" : ""}`}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-tinta-suave">Local</dt>
            <dd className="font-semibold">
              {sede ? `${sede.estadio}, ${sede.cidade}` : "A definir"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-tinta-suave">Onde assistir</dt>
            <dd className="mt-1 flex flex-wrap gap-2">
              {partida.canais.length === 0 && <span className="font-semibold">A definir</span>}
              {partida.canais.map((canal) => (
                <EtiquetaDeCanal key={canal} canal={canal} />
              ))}
            </dd>
          </div>
        </dl>
        <p className="border-t border-borda px-4 py-2 font-dados text-xs text-tinta-suave">
          Horário de Brasília. Data, local e canal podem ser alterados pela FPF.
        </p>
      </div>

      {doGrupo.length > 0 && (
        <div className="mt-8">
          <Secao titulo={`Outros jogos do grupo ${grupo}`}>
            <ListaDeJogos
              partidas={doGrupo.filter((item) => item.id !== partida.id)}
              agora={agora}
              comDia
            />
          </Secao>
        </div>
      )}

      {!grupo && (
        <div className="mt-8">
          <Secao titulo="De onde vêm os clubes">
            {origens.length > 0 ? (
              <ListaDeJogos partidas={origens} agora={agora} comDia />
            ) : (
              <ul className="flex flex-wrap gap-x-6">
                {gruposDeOrigem.map((numero) => (
                  <li key={numero}>
                    <Link para={{ secao: "grupo", numero }} className={CLASSE_DE_LINK}>
                      Classificação do grupo {numero}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Secao>
          {proxima && (
            <Secao titulo="Quem vencer joga">
              <ListaDeJogos partidas={[proxima]} agora={agora} comDia />
            </Secao>
          )}
        </div>
      )}
    </div>
  );
};
