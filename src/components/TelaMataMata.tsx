import { useRef } from "react";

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
              className="flex min-h-11 items-center rounded-lg border border-borda bg-superficie px-4 font-semibold transition-colors hover:border-tinta-suave aria-[current]:border-destaque aria-[current]:bg-destaque aria-[current]:text-sobre-destaque"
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
      className={`flex min-h-12 items-center gap-2 px-3 py-1.5 ${
        passou ? "font-bold" : vencedor || !certo ? "text-tinta-suave" : ""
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

const Confronto = ({ partida, agora }: { partida: Partida; agora: Date }) => (
  <Link
    para={{ secao: "partida", id: partida.id }}
    className="block w-full overflow-hidden rounded-xl border border-borda bg-superficie shadow-sm transition-colors hover:border-tinta-suave"
  >
    <span className="flex min-h-9 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-borda bg-trilho px-3 py-1 font-dados text-xs text-tinta-suave">
      <span>
        {partida.fase !== "final" && `Partida ${Number(partida.id.slice(3))} · `}
        {partida.inicio
          ? `${diaCurto(diaDe(partida.inicio))}, ${horaDe(partida.inicio)}`
          : diasReservados(partida.fase)}
      </span>
      {(partida.situacao !== "agendado" || partida.inicio) && (
        <EtiquetaDeSituacao partida={partida} agora={agora} />
      )}
    </span>
    <span className="block divide-y divide-borda">
      <LinhaDaVaga partida={partida} lado="mandante" />
      <LinhaDaVaga partida={partida} lado="visitante" />
    </span>
  </Link>
);

/** No desktop, as linhas ligam cada par de jogos ao seguinte. No celular, as fases empilham. */
const SAIDA =
  "lg:after:absolute lg:after:-right-5 lg:after:w-5 lg:after:border-tinta-suave lg:after:border-r " +
  "lg:odd:after:top-1/2 lg:odd:after:bottom-0 lg:odd:after:border-t " +
  "lg:even:after:top-0 lg:even:after:bottom-1/2 lg:even:after:border-b";
const ENTRADA =
  "lg:before:absolute lg:before:-left-5 lg:before:top-1/2 lg:before:w-5 lg:before:border-t lg:before:border-tinta-suave";

export const TelaMataMata = ({ vista: pedida }: { vista: Vista | null }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const provisorios = useProvisorios();
  const { meuTime } = useMeuTime();

  const colunas = (vista: Vista) =>
    idsDaVista(vista).map((ids) => ids.map((id) => partidas.find((item) => item.id === id)!));
  const quartasDefinidas = colunas("final")[0]!.every(({ mandante, visitante }) =>
    [mandante, visitante].every(({ tipo }) => tipo === "clube"),
  );
  const grupo = ACERVO.grupos.find(({ clubes }) => meuTime && clubes.includes(meuTime.id));
  const vista = pedida ?? (quartasDefinidas ? "final" : setorDoGrupo(grupo?.numero ?? 1));

  const fases = colunas(vista);
  const jogos = fases.flat();

  return (
    <Pagina titulo="Mata-mata" descricao="Jogo único; empate vai direto aos pênaltis">
      <FaixaDeVistas escolhida={vista} />
      <p className="my-4 max-w-3xl text-tinta-suave">
        {vista === "final"
          ? "Os vencedores das oitavas, um de cada parte da chave, disputam o título."
          : `Os dois primeiros dos grupos ${4 * vista - 3} a ${4 * vista} disputam uma vaga nas quartas de final.`}
        {jogos.some(({ id }) => provisorios[id]) &&
          " Clube provisório é quem ocuparia a vaga se o grupo acabasse agora."}
      </p>
      <AvisoDePlacar partidas={jogos} agora={agora} />
      <div className="mt-4 grid gap-8 lg:grid-cols-3 lg:gap-10">
        {fases.map((daFase, coluna) => {
          const { fase } = daFase[0]!;
          return (
            <section key={fase} aria-labelledby={`fase-${fase}`} className="flex flex-col">
              <h2 id={`fase-${fase}`} className="font-titulo text-xl uppercase tracking-wide">
                {NOMES_DAS_FASES[fase]}
              </h2>
              <ol className="mt-2 flex flex-1 flex-col">
                {daFase.map((partida) => (
                  <li
                    key={partida.id}
                    className={`relative flex flex-1 items-center py-1.5 ${
                      coluna < fases.length - 1 ? SAIDA : ""
                    } ${coluna > 0 ? ENTRADA : ""}`}
                  >
                    <Confronto partida={partida} agora={agora} />
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </Pagina>
  );
};
