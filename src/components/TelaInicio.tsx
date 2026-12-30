import { diaDe, diaPorExtenso, jogosDoClube, numerosDoTorneio, proximosJogos } from "@/agenda-core";
import { comPosicao } from "@/artilharia-core";
import { Cartao } from "@/src/components/Cartao";
import { FaixaDoCampeao } from "@/src/components/FaixaDoCampeao";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { TabelaDeArtilheiros } from "@/src/components/TabelaDeArtilheiros";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import { useAgora } from "@/src/useAgora";
import { useArtilharia } from "@/src/useArtilharia";
import { useMeuTime } from "@/src/useMeuTime";

const LIMITE = 6;

const ESTADOS = new Set(ACERVO.clubes.map((clube) => clube.uf)).size;
const CIDADES = new Set(ACERVO.sedes.map((sede) => sede.cidade)).size;

const Indicadores = () => {
  const partidas = usePartidas();
  const { porEtapa, gols, golsPorJogo } = numerosDoTorneio(partidas);
  const indicadores = [
    { nome: "Clubes", valor: ACERVO.clubes.length, nota: `de ${ESTADOS} UFs` },
    { nome: "Cidades-sede", valor: CIDADES, nota: `${ACERVO.sedes.length} sedes` },
    { nome: "Encerrados", valor: porEtapa.encerrados, nota: `de ${partidas.length} jogos` },
    { nome: "Ao vivo", valor: porEtapa["ao-vivo"], nota: "agora", cor: "text-perigo" },
    { nome: "Agendados", valor: porEtapa.agendados, nota: "a disputar", cor: "text-tinta-suave" },
    {
      nome: "Gols",
      valor: gols,
      nota:
        golsPorJogo === null
          ? "nenhum resultado"
          : `${golsPorJogo.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} por jogo`,
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {indicadores.map(({ nome, valor, nota, cor = "text-destaque" }) => (
        <div
          key={nome}
          className="rounded-2xl border border-borda bg-superficie p-4 font-dados text-[11px] uppercase tracking-wider text-tinta-suave shadow-sm"
        >
          <dt>{nome}</dt>
          <dd>
            <span className={`mt-1 block font-titulo text-3xl leading-none md:text-4xl ${cor}`}>
              {valor}
            </span>
            <span className="mt-1 block">{nota}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
};

/** Não ocupa espaço enquanto não há nenhuma súmula lida. */
const Artilheiros = () => {
  const artilharia = useArtilharia();
  if (typeof artilharia === "string" || artilharia.data.length === 0) return null;
  return (
    <div className="mt-4">
      <Cartao>
        <Secao
          titulo="Artilharia"
          acao={
            <Link para={{ secao: "artilharia" }} className={CLASSE_DE_LINK}>
              Ver a lista completa
            </Link>
          }
        >
          <TabelaDeArtilheiros artilheiros={comPosicao(artilharia.data).slice(0, 5)} />
        </Secao>
      </Cartao>
    </div>
  );
};

const MeuTime = ({ agora }: { agora: Date }) => {
  const partidas = usePartidas();
  const { meuTime } = useMeuTime();

  if (!meuTime) {
    return (
      <Secao titulo="Meu time">
        <p>Escolha um clube para ver os próximos jogos dele aqui.</p>
        <Link para={{ secao: "clubes" }} className={CLASSE_DE_LINK}>
          Escolher meu time
        </Link>
      </Secao>
    );
  }

  const proximo = proximosJogos(jogosDoClube(partidas, meuTime.id), agora);
  return (
    <Secao
      titulo={`Meu time: ${meuTime.nome}`}
      acao={
        <Link para={{ secao: "clube", id: meuTime.id }} className={CLASSE_DE_LINK}>
          Ver todos os jogos do clube
        </Link>
      }
    >
      {proximo ? (
        <ListaDeJogos partidas={proximo.jogos} agora={agora} comDia emPainel />
      ) : (
        <p>Nenhum próximo jogo publicado para este clube.</p>
      )}
    </Secao>
  );
};

export const TelaInicio = () => {
  const agora = useAgora();
  const proximos = proximosJogos(usePartidas(), agora);
  const ehHoje = proximos?.dia === diaDe(agora);

  return (
    <Pagina
      titulo="Copa São Paulo de Futebol Júnior"
      descricao="De 2 a 25 de janeiro de 2027"
    >
      <FaixaDoCampeao />
      <Indicadores />

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <Cartao>
          <Secao
            titulo={
              !proximos
                ? "Próximos jogos"
                : ehHoje
                  ? "Jogos de hoje"
                  : `Próximos jogos: ${diaPorExtenso(proximos.dia)}`
            }
            acao={
              proximos && (
                <Link para={{ secao: "jogos", dia: proximos.dia }} className={CLASSE_DE_LINK}>
                  Ver todos os jogos do dia
                </Link>
              )
            }
          >
            {proximos ? (
              <ListaDeJogos partidas={proximos.jogos.slice(0, LIMITE)} agora={agora} emPainel />
            ) : (
              <p>Não há próximos jogos publicados.</p>
            )}
          </Secao>
        </Cartao>

        <Cartao>
          <MeuTime agora={agora} />
        </Cartao>
      </div>
      <Artilheiros />
    </Pagina>
  );
};
