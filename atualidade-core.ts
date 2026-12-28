/**
 * Quando um "ao vivo" deixou de merecer confiança. Vale para o servidor, que perde o ESPN,
 * e para o navegador, que perde o servidor. Só marca jogos ao vivo: um placar final não envelhece.
 */

import type { MemoriaEspn } from "@/espn-core";
import type { Manual, Partida } from "@/src/types";

const MINUTO = 60_000;
/** Seis consultas perdidas. Menos que isso acusaria qualquer soluço da rede. */
export const LIMITE_SEM_CONFIRMAR = 3 * MINUTO;
/** Nenhum jogo dura tanto: alguém esqueceu de encerrá-lo. */
const LIMITE_DO_JOGO = 180 * MINUTO;

export const marcarDesatualizadas = (
  partidas: Partida[],
  { vistos }: Pick<MemoriaEspn, "vistos">,
  { partidas: lancados }: Pick<Manual, "partidas">,
  agora: Date,
): Partida[] =>
  partidas.map((partida) => {
    if (partida.situacao !== "ao-vivo") return partida;
    const aMao = lancados[partida.id]?.situacao !== undefined;
    const desde = aMao ? null : (vistos[partida.id] ?? null);
    const passou = (instante: string | null, limite: number) =>
      instante !== null && agora.getTime() - Date.parse(instante) > limite;
    const velho =
      passou(partida.inicio, LIMITE_DO_JOGO) ||
      // Quem lança à mão só escreve quando sai gol: o silêncio dele não é sinal de atraso.
      (!aMao && (desde === null || passou(desde, LIMITE_SEM_CONFIRMAR)));
    return velho ? { ...partida, desatualizada: { desde } } : partida;
  });

/** O que o navegador sabe da própria conversa com o servidor. Instantes em milissegundos. */
export interface Contato {
  /** A última resposta boa; nulo se nunca houve. */
  respondeu: number | null;
  /** A última tentativa que falhou depois dela; nulo se a última deu certo. */
  falhou: number | null;
}

export const semContato = ({ respondeu, falhou }: Contato): boolean =>
  falhou !== null && (respondeu === null || falhou - respondeu > LIMITE_SEM_CONFIRMAR);

/** Sem contato, nenhum "ao vivo" na tela pode ser confirmado. */
export const marcarSemContato = (partidas: Partida[], contato: Contato): Partida[] => {
  if (!semContato(contato) || contato.respondeu === null) return partidas;
  const desde = new Date(contato.respondeu).toISOString();
  return partidas.map((partida) =>
    partida.situacao === "ao-vivo" && !partida.desatualizada
      ? { ...partida, desatualizada: { desde } }
      : partida,
  );
};
