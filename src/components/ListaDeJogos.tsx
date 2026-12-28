import { clubeDaVaga, diaDaSemana, diaDe } from "@/agenda-core";
import { diaCurto, diasReservados, lugarNoTorneio, nomeDaVaga } from "@/pagina-core";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeCanal, EtiquetaDeSituacao } from "@/src/components/Etiquetas";
import { Placar } from "@/src/components/Placar";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import type { Partida, Vaga } from "@/src/types";

const Lado = ({ vaga, direita = false }: { vaga: Vaga; direita?: boolean }) => {
  const clube = clubeDaVaga(vaga, ACERVO);
  return (
    <span
      className={`flex min-w-0 flex-col items-center gap-2 text-center sm:gap-3 ${
        direita ? "sm:flex-row-reverse sm:text-right" : "sm:flex-row sm:text-left"
      }`}
    >
      {clube && <Escudo clube={clube} />}
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{nomeDaVaga(vaga, ACERVO)}</span>
        {clube && <span className="font-dados text-xs text-tinta-suave">{clube.uf}</span>}
      </span>
    </span>
  );
};

interface PropsDoCartao {
  partida: Partida;
  agora: Date;
  comDia: boolean;
}

const CartaoDeJogo = ({ partida, agora, comDia }: PropsDoCartao) => {
  const sede = ACERVO.sedes.find((item) => item.id === partida.sede);
  const dia = partida.inicio && diaDe(partida.inicio);
  const data = dia ? `${diaDaSemana(dia)}, ${diaCurto(dia)}` : diasReservados(partida.fase);
  // Nas listas com data, que são de um grupo ou clube, o grupo é óbvio; a fase, não.
  const lugar = (!comDia || partida.fase !== "grupos") && lugarNoTorneio(partida);

  return (
    <Link
      para={{ secao: "partida", id: partida.id }}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-borda bg-superficie shadow-sm transition-colors hover:border-tinta-suave"
    >
      <span className="flex flex-wrap items-center justify-between gap-2 border-b border-borda bg-trilho px-4 py-2 font-dados text-xs text-tinta-suave">
        <span>
          {[comDia && data, lugar].filter(Boolean).join(" · ")}
        </span>
        <EtiquetaDeSituacao partida={partida} agora={agora} />
      </span>
      <span className="grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4">
        <Lado vaga={partida.mandante} />
        <span className="font-titulo text-2xl tracking-wide">
          <Placar partida={partida} />
        </span>
        <Lado vaga={partida.visitante} direita />
      </span>
      <span className="flex flex-wrap items-center justify-between gap-2 border-t border-borda px-4 py-2.5 text-sm text-tinta-suave">
        <span>{sede ? `${sede.estadio}, ${sede.cidade}` : "Local a definir"}</span>
        <span className="flex flex-wrap gap-2">
          {partida.canais.map((canal) => (
            <EtiquetaDeCanal key={canal} canal={canal} />
          ))}
        </span>
      </span>
    </Link>
  );
};

interface Props {
  partidas: Partida[];
  agora: Date;
  /** Mostra a data em cada jogo, quando a lista mistura dias. */
  comDia?: boolean;
}

export const ListaDeJogos = ({ partidas, agora, comDia = false }: Props) => (
  <ul className="grid gap-3 lg:grid-cols-2">
    {partidas.map((partida) => (
      <li key={partida.id}>
        <CartaoDeJogo partida={partida} agora={agora} comDia={comDia} />
      </li>
    ))}
  </ul>
);
