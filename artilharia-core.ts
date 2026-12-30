/** A artilharia a partir das súmulas: o que guardar, quando buscar e como ordenar. */

import { etapaDe } from "@/agenda-core";
import { numeroNaChave } from "@/chave-core";
import { palavras } from "@/clube-core";
import type { Artilheiro, Clube, Partida } from "@/src/types";

const JOGOS_DA_PRIMEIRA_FASE = 192;

/** Na súmula, o mata-mata continua a numeração da tabela: a partida 1 é o jogo 193. */
export const numeroDaSumula = (partida: Partida): number | null => {
  const naChave = numeroNaChave(partida);
  return naChave === null ? (partida.numeroFpf ?? null) : JOGOS_DA_PRIMEIRA_FASE + naChave;
};

export interface Gol {
  /** Completo, para somar gols do mesmo atleta em jogos diferentes. Não vai para a API. */
  nome: string;
  apelido: string | null;
  clube: string;
  penalti: boolean;
}

export interface SumulaLida {
  lidaEm: string;
  /** Na ordem da nossa partida. */
  gols: [number, number];
  /** Sem os gols contra, que não contam para a artilharia. */
  autores: Gol[];
}

export interface MemoriaDasSumulas {
  mudouEm: string | null;
  /** Pelo `id` da partida. */
  sumulas: Record<string, SumulaLida>;
}

export const SEM_SUMULAS: MemoriaDasSumulas = { mudouEm: null, sumulas: {} };

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const ehGol = (valor: unknown): boolean =>
  ehObjeto(valor) &&
  typeof valor.nome === "string" &&
  (valor.apelido === null || typeof valor.apelido === "string") &&
  typeof valor.clube === "string" &&
  typeof valor.penalti === "boolean";

/** O que não vale é descartado: a súmula é lida de novo. */
export const lerMemoriaDasSumulas = (bruto: unknown): MemoriaDasSumulas => {
  if (!ehObjeto(bruto) || !ehObjeto(bruto.sumulas)) return SEM_SUMULAS;
  const validas = Object.entries(bruto.sumulas).filter(
    ([, valor]) =>
      ehObjeto(valor) &&
      typeof valor.lidaEm === "string" &&
      !Number.isNaN(Date.parse(valor.lidaEm)) &&
      Array.isArray(valor.gols) &&
      valor.gols.length === 2 &&
      valor.gols.every(Number.isInteger) &&
      Array.isArray(valor.autores) &&
      valor.autores.every(ehGol),
  );
  return {
    mudouEm: typeof bruto.mudouEm === "string" ? bruto.mudouEm : null,
    // O filtro acima acabou de provar o formato.
    sumulas: Object.fromEntries(validas) as MemoriaDasSumulas["sumulas"],
  };
};

const LIGACOES = new Set(["de", "da", "do", "das", "dos", "e"]);

/** Os dois primeiros nomes; com `inteiro`, também o último, para separar dois xarás. */
const doisNomes = (nome: string, inteiro: boolean): string => {
  const partes = nome.split(" ").filter(Boolean);
  const segundo = partes.findIndex((parte, i) => i > 0 && !LIGACOES.has(parte.toLowerCase()));
  const curto = partes.slice(0, segundo + 1);
  return [...curto, ...(inteiro ? partes.slice(Math.max(segundo + 1, partes.length - 1)) : [])].join(" ");
};

/**
 * O apelido, quando diz algo além do primeiro nome; senão, os dois primeiros nomes. A súmula
 * não informa como o atleta é conhecido; em 2026 esta regra foi a que mais acertou.
 */
export const nomeCurto = (nome: string, apelido: string | null, inteiro = false): string => {
  const [primeiro = ""] = palavras(nome);
  const doApelido = palavras(apelido ?? "").join(" ");
  if (apelido && doApelido && doApelido !== primeiro) return apelido;
  return doisNomes(nome, inteiro) || nome;
};

/** Mais gols primeiro. Empatados ficam em ordem alfabética: não há critério oficial. */
export const montarArtilharia = ({ sumulas }: Pick<MemoriaDasSumulas, "sumulas">): Artilheiro[] => {
  const porAtleta = new Map<string, Artilheiro & Pick<Gol, "apelido"> & { completo: string }>();
  // Em ordem de partida, para o resultado não depender de quando cada súmula chegou.
  for (const [, { autores }] of Object.entries(sumulas).sort(([a], [b]) => a.localeCompare(b)))
    for (const { nome: completo, apelido, clube, penalti } of autores) {
      const chave = `${clube} ${palavras(completo).join(" ")}`;
      const atual = porAtleta.get(chave) ?? {
        nome: nomeCurto(completo, apelido), clube, gols: 0, penaltis: 0, completo, apelido,
      };
      atual.gols += 1;
      if (penalti) atual.penaltis += 1;
      porAtleta.set(chave, atual);
    }
  const atletas = [...porAtleta.values()];
  const temXara = ({ nome, clube }: Artilheiro) =>
    atletas.filter((outro) => outro.clube === clube && outro.nome === nome).length > 1;
  const lista = atletas.map((atleta): Artilheiro => {
    const { nome, clube, gols, penaltis, completo, apelido } = atleta;
    return { nome: temXara(atleta) ? nomeCurto(completo, apelido, true) : nome, clube, gols, penaltis };
  });
  return lista.sort(
    (a, b) => b.gols - a.gols || a.nome.localeCompare(b.nome, "pt-BR") || a.clube.localeCompare(b.clube),
  );
};

/** A posição de cada um; empatados dividem a mesma, e a seguinte pula: 1, 1, 3. */
export const comPosicao = <T extends Pick<Artilheiro, "gols">>(lista: T[]): (T & { posicao: number })[] =>
  lista.map((item) => ({ ...item, posicao: lista.findIndex(({ gols }) => gols === item.gols) + 1 }));

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
/** Em 2026 nenhuma súmula saiu antes de meia hora depois do jogo. */
const DO_INICIO_A_SUMULA = 2 * HORA;
/** Metade sai em 75 minutos e quase todas em seis horas; as outras não têm pressa. */
const PRAZO_COMUM = 8 * HORA;
/** A FPF pode corrigir uma súmula recém-publicada. */
const PRAZO_DE_CORRECAO = 48 * HORA;
const RELEITURA = 6 * HORA;
const POR_VOLTA = 20;

/** As partidas cuja súmula vale buscar agora. `tentativas`: a última de cada uma, em milissegundos. */
export const sumulasABuscar = (
  partidas: Partida[],
  { sumulas }: Pick<MemoriaDasSumulas, "sumulas">,
  tentativas: ReadonlyMap<string, number>,
  agora: Date,
): Partida[] =>
  partidas
    .filter((partida) => {
      if (etapaDe(partida) !== "encerrados" || numeroDaSumula(partida) === null) return false;
      // Sem horário marcado, conta como um jogo já antigo.
      const passado = partida.inicio ? agora.getTime() - Date.parse(partida.inicio) : PRAZO_COMUM;
      if (passado < DO_INICIO_A_SUMULA) return false;
      const lida = sumulas[partida.id];
      if (lida) {
        const idade = agora.getTime() - Date.parse(lida.lidaEm);
        if (passado > PRAZO_DE_CORRECAO || idade < RELEITURA) return false;
      }
      const intervalo = passado < PRAZO_COMUM ? 10 * MINUTO : HORA;
      return agora.getTime() - (tentativas.get(partida.id) ?? -Infinity) >= intervalo;
    })
    // Quem está há mais tempo sem tentativa vai primeiro: ninguém fica para trás.
    .sort((a, b) => (tentativas.get(a.id) ?? 0) - (tentativas.get(b.id) ?? 0))
    .slice(0, POR_VOLTA);

/** Súmulas cujo resultado não é o do site: um dos dois está errado. */
export const placaresDiferentes = (
  partidas: Partida[],
  { sumulas }: Pick<MemoriaDasSumulas, "sumulas">,
): string[] =>
  partidas.flatMap(({ id, situacao, gols }) => {
    const lida = sumulas[id];
    return lida && situacao === "encerrado" && gols && String(gols) !== String(lida.gols)
      ? [`${id}: a súmula diz ${lida.gols.join(" x ")}, e o site, ${gols.join(" x ")}`]
      : [];
  });

/** Só os clubes que existem: a memória pode ser de uma versão anterior do site. */
export const clubesConhecidos = (lista: Artilheiro[], clubes: Clube[]): Artilheiro[] =>
  lista.filter(({ clube }) => clubes.some(({ id }) => id === clube));
