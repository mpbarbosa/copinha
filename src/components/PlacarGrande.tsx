import { clubeDaVaga, diaDe, diaPorExtenso, horaDe } from "@/agenda-core";
import { vistaDaPartida } from "@/chave-core";
import { diasReservados, lugarNoTorneio, nomeDaVaga } from "@/pagina-core";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeSituacao, NOMES_DOS_CANAIS } from "@/src/components/Etiquetas";
import { Placar } from "@/src/components/Placar";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { useProvisorios } from "@/src/partidas";
import type { Partida } from "@/src/types";

const Lado = ({ partida, lado }: { partida: Partida; lado: "mandante" | "visitante" }) => {
  const idProvisorio = useProvisorios()[partida.id]?.[lado];
  const vaga = partida[lado];
  const clube = clubeDaVaga(vaga, ACERVO);
  const provisorio = ACERVO.clubes.find(({ id }) => id === idProvisorio);
  if (clube)
    return (
      <Link
        para={{ secao: "clube", id: clube.id }}
        className="flex min-w-0 flex-col items-center gap-3 rounded-2xl text-center transition-colors hover:text-destaque md:flex-1"
      >
        <Escudo clube={clube} tamanho="placar" />
        <span className="font-titulo text-lg uppercase leading-tight tracking-wider">
          {clube.nome}
          <span className="block font-dados text-xs text-tinta-suave">{clube.uf}</span>
        </span>
      </Link>
    );
  return (
    <div className="min-w-0 text-center md:flex-1">
      <p className="font-titulo text-lg uppercase tracking-wider">{nomeDaVaga(vaga, ACERVO)}</p>
      {provisorio && (
        <p className="mt-1 text-sm text-tinta-suave">Hoje seria {provisorio.nome} (provisório)</p>
      )}
    </div>
  );
};

const CLASSE_DO_LUGAR =
  "inline-flex min-h-11 items-center rounded-full border border-borda bg-trilho px-4 font-dados text-[11px] font-bold uppercase tracking-widest transition-colors hover:border-destaque hover:text-destaque";

/** O jogo em destaque: clubes nas pontas, placar ou hora no centro e o estádio embaixo. */
export const PlacarGrande = ({ partida, agora }: { partida: Partida; agora: Date }) => {
  const sede = ACERVO.sedes.find((item) => item.id === partida.sede);
  const { grupo, inicio } = partida;

  return (
    <div className="rounded-2xl border border-borda bg-superficie p-5 shadow-sm md:p-8">
      <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
        <Lado partida={partida} lado="mandante" />
        <div className="flex flex-col items-center gap-3 text-center">
          <EtiquetaDeSituacao partida={partida} agora={agora} />
          <p className="font-titulo text-7xl leading-none tracking-tight lg:text-8xl">
            <Placar partida={partida} />
          </p>
          <p className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">
            {inicio ? diaPorExtenso(diaDe(inicio)) : diasReservados(partida.fase)}
            {inicio && partida.gols && `, ${horaDe(inicio)}`}
            {!inicio && partida.situacao === "agendado" && ", horário a definir"}
          </p>
          <Link
            para={
              grupo
                ? { secao: "grupo", numero: grupo }
                : { secao: "mata-mata", vista: vistaDaPartida(partida.id) }
            }
            className={CLASSE_DO_LUGAR}
          >
            {lugarNoTorneio(partida)}
          </Link>
        </div>
        <Lado partida={partida} lado="visitante" />
      </div>

      <div className="mt-8 border-t border-borda pt-6 text-center">
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {sede ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-titulo uppercase tracking-widest text-alerta">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {sede.cidade}
              </span>
              <span>{sede.estadio}</span>
            </>
          ) : (
            "Local a definir"
          )}
        </p>
        <p className="mt-2 font-dados text-[11px] text-tinta-suave">
          Horário de Brasília. Data, local e canal podem ser alterados pela FPF.
        </p>
      </div>
    </div>
  );
};

export const OndeAssistir = ({ partida }: { partida: Partida }) => (
  <div className="mt-6">
    <h2 className="font-titulo text-xl uppercase tracking-wide">Onde assistir</h2>
    {partida.canais.length > 0 ? (
      <ul className="mt-3 flex flex-wrap gap-3">
        {partida.canais.map((canal) => (
          <li
            key={canal}
            className="grid min-h-16 min-w-24 place-items-center rounded-xl border border-borda bg-superficie px-5 font-titulo uppercase tracking-wide"
          >
            {NOMES_DOS_CANAIS[canal]}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-2 text-tinta-suave">Canal a definir.</p>
    )}
  </div>
);
