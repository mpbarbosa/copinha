import { jogosDoClube } from "@/agenda-core";
import { desfechoDoTorneio, FINAL, retrospectoDoClube, type Desfecho } from "@/campeao-core";
import { semVencedor } from "@/chave-core";
import { diasReservados, NOME_DO_SITE } from "@/pagina-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { Escudo } from "@/src/components/Escudo";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { PlacarGrande } from "@/src/components/PlacarGrande";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Partida } from "@/src/types";
import { useAgora } from "@/src/useAgora";

const acharClube = (id: string) => ACERVO.clubes.find((clube) => clube.id === id)!;

const VerChave = () => (
  <Link para={{ secao: "mata-mata", vista: "final" }} className={CLASSE_DE_LINK}>
    Ver a fase final
  </Link>
);

const Retrospecto = ({ partidas, clube }: { partidas: Partida[]; clube: string }) => {
  const { jogos, vitorias, empates, derrotas, golsPro, golsContra, nosPenaltis } =
    retrospectoDoClube(partidas, clube);
  const numeros = [
    { nome: "Jogos", valor: jogos },
    { nome: "Vitórias", valor: vitorias },
    {
      nome: "Empates",
      valor: empates,
      nota: nosPenaltis > 0 && `${nosPenaltis} com vitória nos pênaltis`,
    },
    { nome: "Derrotas", valor: derrotas },
    { nome: "Gols feitos", valor: golsPro },
    { nome: "Gols sofridos", valor: golsContra },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {numeros.map(({ nome, valor, nota }) => (
        <div
          key={nome}
          className="rounded-2xl border border-borda bg-superficie p-4 font-dados text-[11px] uppercase tracking-wider text-tinta-suave shadow-sm"
        >
          <dt>{nome}</dt>
          <dd>
            <span className="mt-1 block font-titulo text-3xl leading-none text-destaque md:text-4xl">
              {valor}
            </span>
            {nota && <span className="mt-1 block">{nota}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
};

const Decidido = ({ desfecho, partidas }: { desfecho: Desfecho; partidas: Partida[] }) => {
  const agora = useAgora();
  const campeao = acharClube(desfecho.campeao);
  const vice = acharClube(desfecho.vice);
  const ateAFinal = jogosDoClube(partidas, campeao.id).filter(({ id }) => id !== FINAL);

  return (
    <div className="mx-auto mt-8 max-w-7xl px-4">
      <div className="flex flex-col items-center rounded-3xl border border-alerta/40 bg-festa px-4 py-8 text-center md:py-12">
        <span aria-hidden="true" className="text-5xl">
          🏆
        </span>
        <p className="mt-3 font-dados text-xs font-bold uppercase tracking-widest text-alerta">
          Campeão da {NOME_DO_SITE}
        </p>
        <h1 className="mt-2 font-titulo text-4xl uppercase leading-tight tracking-wide md:text-6xl">
          {campeao.nome}
          <span className="sr-only">, campeão da {NOME_DO_SITE}</span>
        </h1>
        <p className="mt-1 mb-5 font-dados text-sm text-tinta-suave">{campeao.uf}</p>
        <Escudo clube={campeao} tamanho="placar" />
        <Link
          para={{ secao: "clube", id: campeao.id }}
          className={`${CLASSE_DE_LINK} mt-4`}
        >
          Página do clube
        </Link>
        <p>
          Vice-campeão:{" "}
          <Link para={{ secao: "clube", id: vice.id }} className={CLASSE_DE_LINK}>
            {vice.nome} ({vice.uf})
          </Link>
        </p>
      </div>

      <div className="mt-8">
        <Secao titulo="A final" acao={<VerChave />}>
          <PlacarGrande partida={desfecho.final} agora={agora} />
        </Secao>
        <Secao titulo="A campanha">
          <Retrospecto partidas={partidas} clube={campeao.id} />
        </Secao>
        <Secao titulo="Os jogos até a final">
          <ListaDeJogos partidas={ateAFinal} agora={agora} comDia />
        </Secao>
      </div>
    </div>
  );
};

const EmAberto = ({ partidas }: { partidas: Partida[] }) => {
  const agora = useAgora();
  const final = partidas.find(({ id }) => id === FINAL)!;
  return (
    <Pagina largura="estreita" titulo="Campeão" descricao={`A final é em ${diasReservados("final")}`}>
      <p className="mb-6">
        {semVencedor([final]).length > 0
          ? "A final terminou, mas ainda não recebemos quem ficou com o título."
          : "O campeão aparece aqui assim que a final terminar."}
      </p>
      <AvisoDePlacar partidas={[final]} agora={agora} />
      <PlacarGrande partida={final} agora={agora} />
      <div className="mt-4">
        <VerChave />
      </div>
    </Pagina>
  );
};

export const TelaCampeao = () => {
  const partidas = usePartidas();
  const desfecho = desfechoDoTorneio(partidas);
  return desfecho ? (
    <Decidido desfecho={desfecho} partidas={partidas} />
  ) : (
    <EmAberto partidas={partidas} />
  );
};
