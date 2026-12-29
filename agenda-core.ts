/** Jogos por dia, próximos jogos e filtros. O instante atual sempre entra por parâmetro. */

import { clubeCorresponde } from "@/clube-core";
import type { Acervo } from "@/route-core";
import type { Canal, Clube, Partida, Vaga } from "@/src/types";

const FUSO = "America/Sao_Paulo";

const formatoDoDia = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const formatoDaHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  hour: "2-digit",
  minute: "2-digit",
});
const formatoDaData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const formatoPorExtenso = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const formatoDaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });

/** O dia em Brasília, como `2027-01-05`. Às 21h de lá já é o dia seguinte em UTC. */
export const diaDe = (instante: Date | string): string => formatoDoDia.format(new Date(instante));

export const horaDe = (inicio: string | null): string =>
  inicio ? formatoDaHora.format(new Date(inicio)) : "A definir";

/** "05/01/2027, 21:30", em Brasília. */
export const dataEHora = (instante: string): string =>
  `${formatoDaData.format(new Date(instante))}, ${horaDe(instante)}`;

/** O placar, se houver; senão a hora do jogo. */
export const placarOuHora = ({ gols, inicio }: Pick<Partida, "gols" | "inicio">): string =>
  gols ? `${gols[0]} × ${gols[1]}` : horaDe(inicio);

/** "sábado, 2 de janeiro" */
export const diaPorExtenso = (dia: string): string => formatoPorExtenso.format(new Date(dia));

/** "sáb" */
export const diaDaSemana = (dia: string): string =>
  formatoDaSemana.format(new Date(dia)).replace(".", "");

const porInicio = (a: Partida, b: Partida): number =>
  (a.inicio ?? "9").localeCompare(b.inicio ?? "9") || a.id.localeCompare(b.id);

export const diasComJogos = (partidas: Partida[]): string[] =>
  [...new Set(partidas.flatMap((partida) => (partida.inicio ? [diaDe(partida.inicio)] : [])))].sort();

export const jogosDoDia = (partidas: Partida[], dia: string): Partida[] =>
  partidas.filter((partida) => partida.inicio && diaDe(partida.inicio) === dia).sort(porInicio);

export const jogosDoGrupo = (partidas: Partida[], grupo: number): Partida[] =>
  partidas.filter((partida) => partida.grupo === grupo).sort(porInicio);

/** Pela sede atual: um jogo transferido muda de página. */
export const jogosDaSede = (partidas: Partida[], sede: string): Partida[] =>
  partidas.filter((partida) => partida.sede === sede).sort(porInicio);

const ocupa = (vaga: Vaga, clube: string): boolean => vaga.tipo === "clube" && vaga.clube === clube;

export const jogosDoClube = (partidas: Partida[], clube: string): Partida[] =>
  partidas
    .filter((partida) => ocupa(partida.mandante, clube) || ocupa(partida.visitante, clube))
    .sort(porInicio);

/** Tempo que um jogo ainda conta como "do momento": dois tempos de 45 e o intervalo. */
const DURACAO = 2 * 60 * 60 * 1000;

const jaAcabou = (partida: Partida, agora: Date): boolean =>
  partida.situacao === "encerrado" ||
  partida.situacao === "wo" ||
  (partida.situacao !== "ao-vivo" &&
    (partida.inicio === null || Date.parse(partida.inicio) + DURACAO <= agora.getTime()));

export interface Proximos {
  dia: string;
  jogos: Partida[];
}

/** O que resta do primeiro dia que ainda tem jogo; nulo se a agenda conhecida acabou. */
export const proximosJogos = (partidas: Partida[], agora: Date): Proximos | null => {
  const restantes = partidas
    .filter((partida) => partida.inicio && !jaAcabou(partida, agora))
    .sort(porInicio);
  if (!restantes[0]?.inicio) return null;
  const dia = diaDe(restantes[0].inicio);
  return { dia, jogos: jogosDoDia(restantes, dia) };
};

export interface Momento {
  emAndamento: Partida[];
  /** A hora passou há pouco e nenhuma fonte informou nada. */
  semPlacar: Partida[];
  aSeguir: Proximos | null;
  /** Os de hoje, do começo mais recente ao mais antigo. */
  encerrados: Partida[];
}

/** O que a tela Ao vivo mostra. Cada jogo aparece em um lugar só. */
export const momento = (partidas: Partida[], agora: Date): Momento => {
  const futuros = partidas.filter(
    ({ situacao, inicio }) =>
      situacao === "agendado" && inicio !== null && Date.parse(inicio) > agora.getTime(),
  );
  return {
    emAndamento: partidas.filter(({ situacao }) => situacao === "ao-vivo").sort(porInicio),
    semPlacar: partidas
      .filter((partida) => semInformacao(partida, agora) && !jaAcabou(partida, agora))
      .sort(porInicio),
    aSeguir: proximosJogos(futuros, agora),
    encerrados: jogosDoDia(partidas, diaDe(agora))
      .filter(({ situacao }) => situacao === "encerrado" || situacao === "wo")
      .reverse(),
  };
};

/** As três listas em que um jogo pode estar. Adiado volta a ser um jogo por disputar. */
export type Etapa = "agendados" | "ao-vivo" | "encerrados";

export const etapaDe = ({ situacao }: Pick<Partida, "situacao">): Etapa =>
  situacao === "ao-vivo"
    ? "ao-vivo"
    : situacao === "encerrado" || situacao === "wo"
      ? "encerrados"
      : "agendados";

export interface Numeros {
  porEtapa: Record<Etapa, number>;
  /** Só dos jogos encerrados com placar; pênaltis não contam. */
  gols: number;
  /** Nula antes do primeiro resultado. */
  golsPorJogo: number | null;
}

export const numerosDoTorneio = (partidas: Partida[]): Numeros => {
  const porEtapa = { agendados: 0, "ao-vivo": 0, encerrados: 0 };
  for (const partida of partidas) porEtapa[etapaDe(partida)] += 1;
  const placares = partidas.flatMap(({ situacao, gols }) =>
    situacao === "encerrado" && gols ? [gols[0] + gols[1]] : [],
  );
  const gols = placares.reduce((soma, valor) => soma + valor, 0);
  return { porEtapa, gols, golsPorJogo: placares.length > 0 ? gols / placares.length : null };
};

/** O dia que `/jogos` abre: hoje, se houver jogo; senão o próximo; senão o último. */
export const diaPadrao = (partidas: Partida[], agora: Date): string | null => {
  const dias = diasComJogos(partidas);
  const hoje = diaDe(agora);
  return dias.find((dia) => dia >= hoje) ?? dias.at(-1) ?? null;
};

/** A hora passou e nenhuma fonte informou nada: não dá para dizer "agendado". */
export const semInformacao = (partida: Partida, agora: Date): boolean =>
  partida.situacao === "agendado" &&
  partida.inicio !== null &&
  Date.parse(partida.inicio) <= agora.getTime();

export const clubeDaVaga = (vaga: Vaga, { clubes }: Pick<Acervo, "clubes">): Clube | null =>
  vaga.tipo === "clube" ? (clubes.find((clube) => clube.id === vaga.clube) ?? null) : null;

export interface Filtros {
  clube: string;
  cidade: string;
  canal: Canal | "";
}

export const SEM_FILTROS: Filtros = { clube: "", cidade: "", canal: "" };

export const filtrarJogos = (partidas: Partida[], filtros: Filtros, acervo: Acervo): Partida[] =>
  partidas.filter((partida) => {
    if (filtros.canal && !partida.canais.includes(filtros.canal)) return false;
    if (filtros.cidade) {
      const sede = acervo.sedes.find((item) => item.id === partida.sede);
      if (sede?.cidade !== filtros.cidade) return false;
    }
    return [partida.mandante, partida.visitante].some((vaga) => {
      const clube = clubeDaVaga(vaga, acervo);
      return clube ? clubeCorresponde(clube, filtros.clube) : !filtros.clube.trim();
    });
  });
