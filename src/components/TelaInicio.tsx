import { diaDe, diaPorExtenso, jogosDoClube, proximosJogos } from "@/agenda-core";
import { Cartao } from "@/src/components/Cartao";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import { useAgora } from "@/src/useAgora";
import { useMeuTime } from "@/src/useMeuTime";

const LIMITE = 6;

const NUMEROS = [
  { nome: "Clubes", valor: ACERVO.clubes.length },
  { nome: "Estados e DF", valor: new Set(ACERVO.clubes.map((clube) => clube.uf)).size },
  { nome: "Cidades-sede", valor: new Set(ACERVO.sedes.map((sede) => sede.cidade)).size },
  {
    nome: "Jogos na 1ª fase",
    valor: ACERVO.partidas.filter((partida) => partida.fase === "grupos").length,
  },
];

const MeuTime = ({ agora }: { agora: Date }) => {
  const partidas = usePartidas();
  const { meuTime } = useMeuTime();

  if (!meuTime) {
    return (
      <Secao titulo="Meu time">
        <Cartao>
          <p>Escolha um clube para ver os próximos jogos dele aqui.</p>
          <Link para={{ secao: "clubes" }} className={CLASSE_DE_LINK}>
            Escolher meu time
          </Link>
        </Cartao>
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
        <ListaDeJogos partidas={proximo.jogos} agora={agora} comDia />
      ) : (
        <Cartao>
          <p>Nenhum próximo jogo publicado para este clube.</p>
        </Cartao>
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
          <ListaDeJogos partidas={proximos.jogos.slice(0, LIMITE)} agora={agora} />
        ) : (
          <Cartao>
            <p>Não há próximos jogos publicados.</p>
          </Cartao>
        )}
      </Secao>

      <MeuTime agora={agora} />

      <Secao titulo="O torneio em números">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {NUMEROS.map(({ nome, valor }) => (
            <div
              key={nome}
              className="flex flex-col-reverse justify-end rounded-xl border border-borda bg-superficie p-4 shadow-sm"
            >
              <dt className="mt-1 text-sm text-tinta-suave">{nome}</dt>
              <dd className="font-titulo text-3xl">{valor}</dd>
            </div>
          ))}
        </dl>
      </Secao>
    </Pagina>
  );
};
