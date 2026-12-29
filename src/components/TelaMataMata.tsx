import { useRef, useState } from "react";

import { clubeDaVaga, diaDe, horaDe } from "@/agenda-core";
import { idsDaVista, setorDoGrupo, vencedorDe, VISTAS, type Vista } from "@/chave-core";
import {
  diaCurto,
  diasReservados,
  NOMES_DAS_FASES,
  nomeDaVaga,
  nomeDaVista,
} from "@/pagina-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { Escudo } from "@/src/components/Escudo";
import { EtiquetaDeSituacao } from "@/src/components/Etiquetas";
import { FaixaDoCampeao } from "@/src/components/FaixaDoCampeao";
import { Pagina } from "@/src/components/Pagina";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas, useProvisorios } from "@/src/partidas";
import type { Partida } from "@/src/types";
import { useAgora } from "@/src/useAgora";
import { useAtivoAVista } from "@/src/useAtivoAVista";
import { useMeuTime } from "@/src/useMeuTime";

const FaixaDeVistas = ({ escolhida }: { escolhida: Vista }) => {
  const faixa = useRef<HTMLElement>(null);
  useAtivoAVista(faixa, String(escolhida));
  return (
    <nav
      ref={faixa}
      aria-label="Partes da chave"
      className="sem-barra relative -mx-4 overflow-x-auto px-4"
    >
      <ul className="flex w-max gap-2 py-1">
        {VISTAS.map((vista) => (
          <li key={vista}>
            <Link
              para={{ secao: "mata-mata", vista }}
              aria-current={vista === escolhida ? "page" : undefined}
              className="flex min-h-11 items-center rounded-full border border-borda bg-superficie px-4 font-dados text-xs uppercase tracking-wider transition-colors hover:border-tinta-suave aria-[current]:border-destaque aria-[current]:bg-destaque aria-[current]:text-sobre-destaque"
            >
              {nomeDaVista(vista)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

/** Um lado do confronto: clube certo, clube provisório ou vaga em aberto. */
const LinhaDaVaga = ({ partida, lado }: { partida: Partida; lado: "mandante" | "visitante" }) => {
  const partidas = usePartidas();
  const idProvisorio = useProvisorios()[partida.id]?.[lado];
  const vaga = partida[lado];
  const certo = clubeDaVaga(vaga, ACERVO);
  const provisorio = !certo && ACERVO.clubes.find(({ id }) => id === idProvisorio);
  const clube = certo ?? provisorio;

  // "Santos ou Avaí", quando já se sabe quem disputa a vaga.
  const origem = vaga.tipo === "vencedor" && partidas.find(({ id }) => id === vaga.partida);
  const candidatos = origem
    ? [origem.mandante, origem.visitante].flatMap((item) => clubeDaVaga(item, ACERVO)?.nome ?? [])
    : [];
  const detalhe = provisorio
    ? `${nomeDaVaga(vaga, ACERVO)}, provisório`
    : candidatos.length === 2 && !certo && candidatos.join(" ou ");

  const indice = lado === "mandante" ? 0 : 1;
  const vencedor = vencedorDe(partida);
  const passou = certo !== null && vencedor === certo.id;

  return (
    <span
      className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-1.5 ${
        provisorio
          ? "border-dashed border-alerta bg-alerta/5"
          : certo && (passou || !vencedor)
            ? `border-destaque/30 bg-destaque/10 ${passou ? "font-bold" : ""}`
            : "border-borda bg-trilho/50 text-tinta-suave"
      }`}
    >
      {clube && <Escudo clube={clube} />}
      <span className="min-w-0 flex-1 leading-tight">
        <span className={`block ${provisorio ? "italic" : ""}`}>
          {clube ? clube.nome : nomeDaVaga(vaga, ACERVO)}
          {clube && <span className="ml-1.5 font-dados text-xs font-normal">{clube.uf}</span>}
        </span>
        {detalhe && <span className="block text-xs">{detalhe}</span>}
      </span>
      {certo && vencedor && !passou && (
        <span className="text-perigo">
          <span aria-hidden="true">✕</span>
          <span className="sr-only">Eliminado</span>
        </span>
      )}
      {passou && (
        <span className="text-destaque">
          <span aria-hidden="true">✓</span>
          <span className="sr-only">Avançou</span>
        </span>
      )}
      {partida.gols && (
        <span className="font-titulo text-xl font-normal">
          {partida.gols[indice]}
          {partida.penaltis && (
            <span className="ml-1 font-dados text-xs">
              ({partida.penaltis[indice]}
              <span className="sr-only"> nos pênaltis</span>)
            </span>
          )}
        </span>
      )}
    </span>
  );
};

interface PropsDoConfronto {
  partida: Partida;
  agora: Date;
  /** Decide um dos lados do jogo que está sob o mouse ou em foco. */
  origem: boolean;
}

const Confronto = ({ partida, agora, origem }: PropsDoConfronto) => {
  const sede = ACERVO.sedes.find(({ id }) => id === partida.sede);
  return (
    <Link
      para={{ secao: "partida", id: partida.id }}
      className={`block rounded-2xl border bg-superficie p-3 transition-colors hover:border-tinta-suave ${
        origem ? "border-destaque ring-2 ring-destaque" : "border-borda"
      }`}
    >
      <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 font-dados text-[11px] uppercase tracking-wider text-tinta-suave">
        <span>
          {partida.fase !== "final" && (
            <strong>{`Partida ${Number(partida.id.slice(3))} · `}</strong>
          )}
          {partida.inicio
            ? `${diaCurto(diaDe(partida.inicio))}, ${horaDe(partida.inicio)}`
            : diasReservados(partida.fase)}
        </span>
        {(partida.situacao !== "agendado" || partida.inicio) && (
          <EtiquetaDeSituacao partida={partida} agora={agora} />
        )}
      </span>
      <span className="mt-2 grid gap-2">
        <LinhaDaVaga partida={partida} lado="mandante" />
        <LinhaDaVaga partida={partida} lado="visitante" />
      </span>
      <span className="mt-2 block font-dados text-[10px] uppercase tracking-wider text-tinta-suave">
        {sede ? `${sede.estadio}, ${sede.cidade}` : "Local a definir"}
      </span>
    </Link>
  );
};

const LEGENDA = [
  { nome: "✓ Classificado", cor: "border-destaque/30 bg-destaque/10 text-destaque" },
  { nome: "Provisório", cor: "border-dashed border-alerta text-alerta" },
  { nome: "Vaga em aberto", cor: "border-borda bg-trilho/50 text-tinta-suave" },
];

export const TelaMataMata = ({ vista: pedida }: { vista: Vista | null }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const provisorios = useProvisorios();
  const { meuTime } = useMeuTime();
  const [apontado, setApontado] = useState<string | null>(null);

  const colunas = (vista: Vista) =>
    idsDaVista(vista).map((ids) => ids.map((id) => partidas.find((item) => item.id === id)!));
  const quartasDefinidas = colunas("final")[0]!.every(({ mandante, visitante }) =>
    [mandante, visitante].every(({ tipo }) => tipo === "clube"),
  );
  const grupo = ACERVO.grupos.find(({ clubes }) => meuTime && clubes.includes(meuTime.id));
  const vista = pedida ?? (quartasDefinidas ? "final" : setorDoGrupo(grupo?.numero ?? 1));

  const fases = colunas(vista);
  const jogos = fases.flat();
  const doApontado = ACERVO.partidas.find(({ id }) => id === apontado);
  const origens = [doApontado?.mandante, doApontado?.visitante].flatMap((vaga) =>
    vaga?.tipo === "vencedor" ? [vaga.partida] : [],
  );

  return (
    <Pagina largura="larga" titulo="Mata-mata" descricao="Jogo único; empate vai direto aos pênaltis">
      <FaixaDoCampeao />
      <FaixaDeVistas escolhida={vista} />
      <div className="mt-4 rounded-3xl border border-borda bg-superficie p-4 shadow-sm md:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <p className="max-w-3xl text-tinta-suave">
            {vista === "final"
              ? "Os vencedores das oitavas, um de cada parte da chave, disputam o título."
              : `Os dois primeiros dos grupos ${4 * vista - 3} a ${4 * vista} disputam uma vaga nas quartas de final.`}
            {jogos.some(({ id }) => provisorios[id]) &&
              " Clube provisório é quem ocuparia a vaga se o grupo acabasse agora."}
          </p>
          <ul aria-label="Legenda" className="flex shrink-0 flex-wrap gap-2">
            {LEGENDA.map(({ nome, cor }) => (
              <li
                key={nome}
                className={`rounded-full border px-3 py-1 font-dados text-[10px] uppercase tracking-wider ${cor}`}
              >
                {nome}
              </li>
            ))}
          </ul>
        </div>
        <AvisoDePlacar partidas={jogos} agora={agora} />
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {fases.map((daFase) => {
            const { fase } = daFase[0]!;
            return (
              <section
                key={fase}
                aria-labelledby={`fase-${fase}`}
                className="rounded-3xl border border-borda bg-trilho/50 p-3 md:p-4"
              >
                <h2 id={`fase-${fase}`} className="font-titulo text-lg uppercase tracking-wide">
                  {NOMES_DAS_FASES[fase]}
                </h2>
                <p className="mt-1 font-dados text-[11px] uppercase tracking-wider text-tinta-suave">
                  {daFase.length === 1 ? "1 confronto" : `${daFase.length} confrontos`}
                </p>
                <ol className="mt-4 grid gap-3">
                  {daFase.map((partida) => (
                    <li
                      key={partida.id}
                      onMouseEnter={() => setApontado(partida.id)}
                      onMouseLeave={() => setApontado(null)}
                      onFocus={() => setApontado(partida.id)}
                      onBlur={() => setApontado(null)}
                    >
                      <Confronto
                        partida={partida}
                        agora={agora}
                        origem={origens.includes(partida.id)}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </Pagina>
  );
};
