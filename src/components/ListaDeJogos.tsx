import { clubeDaVaga, diaDaSemana, diaDe, horaDe } from "@/agenda-core";
import { vencedorDe } from "@/chave-core";
import { diaCurto, diasReservados, lugarNoTorneio, nomeDaVaga } from "@/pagina-core";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeCanal, FaixaDeSituacao } from "@/src/components/Etiquetas";
import { Placar } from "@/src/components/Placar";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import type { Partida } from "@/src/types";

/** No mata-mata, o que o resultado significou para o clube. */
const desfecho = (partida: Partida, clube: string): { texto: string; cor: string } | null => {
  const vencedor = partida.fase === "grupos" ? null : vencedorDe(partida);
  if (!vencedor) return null;
  const final = partida.fase === "final";
  return vencedor === clube
    ? { texto: final ? "Campeão" : "Classificado", cor: "text-destaque" }
    : { texto: final ? "Vice" : "Eliminado", cor: "text-tinta-suave" };
};

const Lado = ({ partida, lado }: { partida: Partida; lado: "mandante" | "visitante" }) => {
  const vaga = partida[lado];
  const clube = clubeDaVaga(vaga, ACERVO);
  const resultado = clube && desfecho(partida, clube.id);
  return (
    <span
      className={`flex min-w-0 flex-col items-center gap-2 text-center sm:gap-3 ${
        lado === "visitante" ? "sm:flex-row-reverse sm:text-right" : "sm:flex-row sm:text-left"
      }`}
    >
      {clube && <Escudo clube={clube} />}
      <span className="min-w-0">
        <span className="block font-semibold leading-tight">{nomeDaVaga(vaga, ACERVO)}</span>
        {clube && (
          <span className="block font-dados text-[11px] tracking-widest text-tinta-suave">
            {clube.uf}
          </span>
        )}
        {resultado && (
          <span
            className={`block font-dados text-[10px] font-bold uppercase tracking-wider ${resultado.cor}`}
          >
            {resultado.texto}
          </span>
        )}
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
  // Sem placar, a hora já está no centro do cartão.
  const quando = [(comDia || !dia) && data, partida.gols && dia && horaDe(partida.inicio)];

  return (
    <Link
      para={{ secao: "partida", id: partida.id }}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-borda bg-superficie transition-colors hover:border-tinta-suave"
    >
      <FaixaDeSituacao partida={partida} agora={agora}>
        {quando.filter(Boolean).join(" · ")}
      </FaixaDeSituacao>
      <span className="grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4">
        <Lado partida={partida} lado="mandante" />
        <span className="font-titulo text-2xl tracking-wider">
          <Placar partida={partida} />
        </span>
        <Lado partida={partida} lado="visitante" />
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-borda bg-trilho/50 px-4 py-3 text-sm text-tinta-suave">
        <span className="font-dados text-[11px] uppercase tracking-widest">
          {lugarNoTorneio(partida)}
        </span>
        <span>{sede ? `${sede.estadio} • ${sede.cidade}` : "Local a definir"}</span>
        <span className="ml-auto flex flex-wrap gap-2">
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
  /** Dentro de um painel, um jogo por linha. */
  emPainel?: boolean;
}

export const ListaDeJogos = ({ partidas, agora, comDia = false, emPainel = false }: Props) => (
  <ul className={`grid gap-3 ${emPainel ? "" : "lg:grid-cols-2"}`}>
    {partidas.map((partida) => (
      <li key={partida.id}>
        <CartaoDeJogo partida={partida} agora={agora} comDia={comDia} />
      </li>
    ))}
  </ul>
);
