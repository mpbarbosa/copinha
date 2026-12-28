/**
 * Tradução do placar do ESPN: valida cada jogo, casa com a nossa tabela e relata o que sobrou.
 *
 * A agenda é nossa. O ESPN só informa situação e placar: nunca cria, remove nem remarca jogos.
 * Um jogo só casa pela data e pelos dois clubes; sem isso vira aviso, e nada é adivinhado.
 */

import { diaDe, horaDe } from "@/agenda-core";
import { diasDaFase } from "@/chave-core";
import type { Clube, Manual, Partida, PlacarEspn } from "@/src/types";

export interface MemoriaEspn {
  /** Quando um placar mudou pela última vez. */
  mudouEm: string | null;
  /** Pelo `id` da partida. */
  placares: Record<string, PlacarEspn>;
  /** Dos jogos ao vivo: quando o ESPN confirmou o placar pela última vez, mudando ou não. */
  vistos: Record<string, string>;
}

export const MEMORIA_VAZIA: MemoriaEspn = { mudouEm: null, placares: {}, vistos: {} };

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
/** Folga entre a nossa data e a do ESPN. Cada clube tem dois dias entre jogos. */
const FOLGA_DA_DATA = 36 * HORA;
/** Um placar antes disso é erro do ESPN ou horário nosso desatualizado. */
const FOLGA_DO_INICIO = 30 * MINUTO;
/** Tempo em que um jogo sem resultado ainda pode estar em campo. */
const DURACAO_MAXIMA = 3 * HORA;

const ESPERA_COM_JOGO = 30_000;
const ESPERA_SEM_JOGO = 10 * MINUTO;
const ESPERA_MAXIMA_COM_FALHA = 5 * MINUTO;

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);
const objeto = (valor: unknown): Record<string, unknown> => (ehObjeto(valor) ? valor : {});
const texto = (valor: unknown): string => (typeof valor === "string" ? valor.slice(0, 60) : "");

const ehPar = (valor: unknown): valor is [number, number] =>
  Array.isArray(valor) &&
  valor.length === 2 &&
  valor.every((item) => Number.isInteger(item) && item >= 0 && item <= 99);

const ehInstante = (valor: unknown): valor is string =>
  typeof valor === "string" && !Number.isNaN(Date.parse(valor));

/** O ESPN manda os gols como texto e os pênaltis como número. */
const numero = (valor: unknown): number =>
  /^\d{1,2}$/.test(String(valor ?? "")) ? Number(valor) : Number.NaN;

const normalizar = (nome: string): string =>
  nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** "Grêmio U20", "CSE S20" e "Bahia Sub-20" viram só o nome do clube. */
const semCategoria = (nome: string): string => normalizar(nome).replace(/ (u|s|sub) ?20$/, "");

interface Time {
  numero: string;
  nome: string;
  gols: number;
  penaltis: number;
}

interface Jogo {
  evento: string;
  inicio: string;
  times: [Time, Time];
  /** Nulo quando a situação não é uma das que sabemos traduzir. */
  situacao: PlacarEspn["situacao"] | null;
  /** O nome que o ESPN deu à situação. */
  original: string;
}

const FINAIS = ["STATUS_FULL_TIME", "STATUS_FINAL", "STATUS_FINAL_AET", "STATUS_FINAL_PEN"];

const traduzirSituacao = (tipo: Record<string, unknown>): Jogo["situacao"] => {
  if (tipo.name === "STATUS_POSTPONED") return "adiado";
  if (tipo.state === "pre") return "agendado";
  if (tipo.state === "in") return "ao-vivo";
  // W.O., cancelado e abandonado dependem de decisão da FPF: entram à mão.
  return tipo.completed === true && FINAIS.some((nome) => nome === tipo.name) ? "encerrado" : null;
};

const lerJogo = (bruto: unknown): Jogo | null => {
  const evento = objeto(bruto);
  const competicao = objeto(lista(evento.competitions)[0]);
  const competidores = lista(competicao.competitors).map(objeto);
  const times = competidores.map((competidor): Time => {
    const time = objeto(competidor.team);
    return {
      numero: texto(time.id),
      nome: texto(time.displayName),
      gols: numero(competidor.score),
      penaltis: numero(competidor.shootoutScore),
    };
  });
  const [um, outro] = times;
  const id = texto(evento.id);
  const inicio = Date.parse(texto(evento.date));
  if (!id || Number.isNaN(inicio) || !um || !outro || times.length !== 2) return null;
  if (!um.nome || !outro.nome) return null;

  const tipo = objeto(objeto(evento.status ?? competicao.status).type);
  return {
    evento: id,
    inicio: new Date(inicio).toISOString(),
    times: [um, outro],
    situacao: traduzirSituacao(tipo),
    original: texto(tipo.name),
  };
};

const clubesPossiveis = (
  time: Time,
  clubes: Clube[],
  apelidos: Readonly<Record<string, string>>,
): string[] => {
  if (Object.hasOwn(apelidos, time.numero)) return [apelidos[time.numero]!];
  const nome = semCategoria(time.nome);
  return clubes
    .filter((clube) =>
      [clube.nome, `${clube.nome} ${clube.uf}`, clube.nomeFpf].some(
        (item) => normalizar(item) === nome,
      ),
    )
    .map(({ id }) => id);
};

const clubeDoLado = (partida: Partida, lado: "mandante" | "visitante"): string | null =>
  partida[lado].tipo === "clube" ? partida[lado].clube : null;

/** O dia do jogo ou, enquanto a FPF não o marca, os dias reservados à fase dele. */
const diasPossiveis = ({ inicio, fase }: Partida): readonly string[] =>
  inicio ? [diaDe(inicio)] : diasDaFase(fase);

export interface LeituraDoDia {
  /** Pelo `id` da partida. Inclui os jogos ainda sem placar. */
  placares: Record<string, PlacarEspn>;
  avisos: string[];
}

/** Do menos ao mais adiantado: entre dois registros do mesmo jogo, vale o mais adiantado. */
const ORDEM: readonly PlacarEspn["situacao"][] = ["agendado", "adiado", "ao-vivo", "encerrado"];
const adiantamento = ({ situacao }: PlacarEspn) => ORDEM.indexOf(situacao);

/** Lança erro se a resposta não tem o formato esperado; um jogo estranho cai sozinho. */
export const lerDia = (
  bruto: unknown,
  partidas: Partida[],
  clubes: Clube[],
  apelidos: Readonly<Record<string, string>>,
  agora: Date,
): LeituraDoDia => {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.events))
    throw new Error("a resposta do ESPN não tem a lista de jogos");

  const placares: LeituraDoDia["placares"] = {};
  const avisos: string[] = [];

  for (const item of bruto.events) {
    const jogo = lerJogo(item);
    if (!jogo) {
      avisos.push(`jogo ilegível: ${texto(objeto(item).id) || "sem número"}`);
      continue;
    }
    const [um, outro] = jogo.times;
    const avisar = (motivo: string) =>
      avisos.push(
        `${diaDe(jogo.inicio)} ${horaDe(jogo.inicio)}, ` +
          `${um.nome} (${um.numero}) x ${outro.nome} (${outro.numero}): ${motivo}`,
      );

    const [deUm, deOutro] = jogo.times.map((time) => clubesPossiveis(time, clubes, apelidos));
    const desconhecidos = [
      ...(deUm!.length ? [] : [um.nome]),
      ...(deOutro!.length ? [] : [outro.nome]),
    ];
    if (desconhecidos.length) {
      avisar(`clube desconhecido: ${desconhecidos.join(" e ")}`);
      continue;
    }

    const doPar = partidas.flatMap((partida) => {
      const mandante = clubeDoLado(partida, "mandante");
      const visitante = clubeDoLado(partida, "visitante");
      if (!mandante || !visitante) return [];
      if (deUm!.includes(mandante) && deOutro!.includes(visitante))
        return [{ partida, lados: [um, outro] as const }];
      if (deOutro!.includes(mandante) && deUm!.includes(visitante))
        return [{ partida, lados: [outro, um] as const }];
      return [];
    });
    const distancia = (partida: Partida) => {
      if (partida.inicio) return Math.abs(Date.parse(partida.inicio) - Date.parse(jogo.inicio));
      // Dois clubes do mesmo grupo podem se reencontrar na 3ª fase: sem data, vale a da fase.
      return diasPossiveis(partida).includes(diaDe(jogo.inicio)) ? 0 : Number.POSITIVE_INFINITY;
    };
    const casados = doPar.filter(({ partida }) => distancia(partida) <= FOLGA_DA_DATA);
    const [casado] = casados;
    if (!casado || casados.length > 1) {
      avisar(
        casado
          ? "mais de um jogo possível"
          : doPar.length
            ? `data distante da tabela (${doPar.map(({ partida }) => partida.id).join(", ")})`
            : "não está na tabela",
      );
      continue;
    }

    const { partida, lados } = casado;
    if (distancia(partida) > 0 && partida.inicio && jogo.situacao === "agendado")
      avisar(`${partida.id} na tabela é ${diaDe(partida.inicio)} ${horaDe(partida.inicio)}`);
    if (!jogo.situacao) {
      avisar(`${partida.id}: situação sem tradução (${jogo.original || "vazia"})`);
      continue;
    }
    const comPlacar = jogo.situacao === "ao-vivo" || jogo.situacao === "encerrado";
    if (
      comPlacar &&
      partida.inicio &&
      Date.parse(partida.inicio) - agora.getTime() > FOLGA_DO_INICIO
    ) {
      avisar(`${partida.id}: placar antes da hora`);
      continue;
    }
    const gols = lados.map((time) => time.gols);
    if (comPlacar && !ehPar(gols)) {
      avisar(`${partida.id}: placar inválido`);
      continue;
    }
    const penaltis = lados.map((time) => time.penaltis);
    const placar: PlacarEspn = {
      evento: jogo.evento,
      situacao: jogo.situacao,
      gols: comPlacar && ehPar(gols) ? gols : null,
      ...(comPlacar && ehPar(penaltis) && { penaltis }),
    };

    const anterior = placares[partida.id];
    if (anterior) avisar(`${partida.id} aparece duas vezes`);
    if (!anterior || adiantamento(placar) > adiantamento(anterior)) placares[partida.id] = placar;
  }
  return { placares, avisos };
};

const mesmoPlacar = (a: PlacarEspn | undefined, b: PlacarEspn): boolean =>
  a !== undefined &&
  a.evento === b.evento &&
  a.situacao === b.situacao &&
  String(a.gols) === String(b.gols) &&
  String(a.penaltis) === String(b.penaltis);

/**
 * A memória com a leitura nova. Devolve a mesma memória quando não há nada a guardar.
 * Jogo ausente da leitura fica como estava: o ESPN omitir não quer dizer que não houve.
 */
export const juntarLeitura = (
  memoria: MemoriaEspn,
  lidos: Record<string, PlacarEspn>,
  agora: Date,
): MemoriaEspn => {
  const mudados = Object.entries(lidos).filter(([id, lido]) => {
    const atual = memoria.placares[id];
    if (mesmoPlacar(atual, lido)) return false;
    if (!atual) return lido.situacao !== "agendado";
    // Jogo adiado costuma ganhar outro registro: o antigo não apaga o que o novo informou.
    if (atual.evento !== lido.evento) return adiantamento(lido) > adiantamento(atual);
    // Encerrado pode ser corrigido, mas não volta a "por começar".
    return !(atual.situacao === "encerrado" && lido.situacao === "agendado");
  });
  const placares = { ...memoria.placares, ...Object.fromEntries(mudados) };
  const confirmados = Object.keys(lidos).filter(
    (id) => placares[id]?.situacao === "ao-vivo" && mesmoPlacar(placares[id], lidos[id]!),
  );
  if (mudados.length === 0 && confirmados.length === 0) return memoria;
  return {
    mudouEm: mudados.length > 0 ? agora.toISOString() : memoria.mudouEm,
    placares,
    vistos: Object.fromEntries([
      ...Object.entries(memoria.vistos).filter(([id]) => placares[id]?.situacao === "ao-vivo"),
      ...confirmados.map((id) => [id, agora.toISOString()]),
    ]),
  };
};

/** Lê a memória gravada em disco. O que não vale é descartado: o ESPN informa de novo. */
export const lerMemoria = (bruto: unknown): MemoriaEspn => {
  if (!ehObjeto(bruto) || !ehObjeto(bruto.placares)) return MEMORIA_VAZIA;
  const { mudouEm } = bruto;
  const validos = Object.entries(bruto.placares).filter(([, valor]) => {
    if (!ehObjeto(valor) || typeof valor.evento !== "string") return false;
    if (!ORDEM.some((situacao) => situacao === valor.situacao)) return false;
    if (valor.penaltis !== undefined && !ehPar(valor.penaltis)) return false;
    return valor.situacao === "ao-vivo" || valor.situacao === "encerrado"
      ? ehPar(valor.gols)
      : valor.gols === null;
  });
  const vistos = Object.entries(objeto(bruto.vistos)).filter(([, valor]) => ehInstante(valor));
  return {
    mudouEm: ehInstante(mudouEm) ? mudouEm : null,
    // O filtro acima acabou de provar o formato.
    placares: Object.fromEntries(validos) as MemoriaEspn["placares"],
    vistos: Object.fromEntries(vistos) as MemoriaEspn["vistos"],
  };
};

/** A tabela com os placares do ESPN por cima. Não cria nem remove jogos. */
export const aplicarEspn = (
  partidas: Partida[],
  { placares }: Pick<MemoriaEspn, "placares">,
): Partida[] =>
  partidas.map((partida) => {
    const placar = placares[partida.id];
    if (!placar) return partida;
    const { evento: _evento, ...resultado } = placar;
    return { ...partida, ...resultado };
  });

/** Jogos que o ESPN deu por encerrados e em que um lançamento à mão diz outra coisa. */
export const divergencias = (
  { placares }: Pick<MemoriaEspn, "placares">,
  { partidas }: Pick<Manual, "partidas">,
): string[] =>
  Object.entries(partidas).flatMap(([id, { situacao, gols, penaltis }]) => {
    const espn = placares[id];
    if (!situacao || espn?.situacao !== "encerrado") return [];
    // O ESPN às vezes omite os pênaltis: a falta deles não contradiz quem os lançou.
    const mesmosPenaltis = !espn.penaltis || String(penaltis) === String(espn.penaltis);
    return situacao === "encerrado" && String(gols) === String(espn.gols) && mesmosPenaltis
      ? []
      : [id];
  });

const emCampo = (partida: Partida, agora: Date): boolean => {
  const { inicio, situacao } = partida;
  if (situacao !== "agendado" && situacao !== "ao-vivo") return false;
  if (!inicio) return situacao === "ao-vivo" && diasPossiveis(partida).includes(diaDe(agora));
  const passado = agora.getTime() - Date.parse(inicio);
  return passado >= 0 && passado <= DURACAO_MAXIMA;
};

const diasDe = (partidas: Partida[]): string[] =>
  [...new Set(partidas.flatMap(diasPossiveis))].sort();

/** Os dias com jogo em campo agora: pedem consulta frequente. */
export const diasEmCampo = (partidas: Partida[], agora: Date): string[] =>
  diasDe(partidas.filter((partida) => emCampo(partida, agora)));

/**
 * Os dias da consulta completa: ontem e hoje, para pegar correções; dias passados com jogo
 * sem resultado, o que recupera o tempo fora do ar; e os dois próximos dias de jogos, para
 * descobrir clubes sem apelido antes de a bola rolar.
 */
export const diasAConsultar = (partidas: Partida[], agora: Date): string[] => {
  const hoje = diaDe(agora);
  const ontem = diaDe(new Date(agora.getTime() - 24 * HORA));
  const todos = diasDe(partidas);
  const semResultado = diasDe(
    partidas.filter(({ situacao }) => situacao === "agendado" || situacao === "ao-vivo"),
  );
  return [
    ...semResultado.filter((dia) => dia < ontem),
    ...todos.filter((dia) => dia === ontem || dia === hoje),
    ...todos.filter((dia) => dia > hoje).slice(0, 2),
  ];
};

/** Quanto esperar até a próxima consulta, em milissegundos. */
export const espera = (partidas: Partida[], falhasSeguidas: number, agora: Date): number => {
  const ritmo = partidas.some((partida) => emCampo(partida, agora))
    ? ESPERA_COM_JOGO
    : Math.min(
        ESPERA_SEM_JOGO,
        // Acorda na hora do próximo jogo, e não até dez minutos depois.
        ...partidas.flatMap(({ inicio }) => {
          const falta = inicio ? Date.parse(inicio) - agora.getTime() : 0;
          return falta > 0 ? [Math.max(falta, 1000)] : [];
        }),
      );
  if (falhasSeguidas === 0) return ritmo;
  // Com o ESPN fora do ar, tenta cada vez menos, até de cinco em cinco minutos.
  return Math.min(ESPERA_COM_JOGO * 2 ** (falhasSeguidas - 1), ESPERA_MAXIMA_COM_FALHA);
};
