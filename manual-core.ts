/**
 * Lançamentos feitos à mão: validação do arquivo e junção com a tabela.
 *
 * Um lançamento inválido é descartado sozinho e relatado em `problemas`; os outros
 * continuam valendo. Nada é corrigido nem completado por conta própria.
 */

import type { Acervo } from "@/route-core";
import type { Lancamento, Manual, Partida, Situacao } from "@/src/types";
import { CANAIS } from "@/tabela-core";

export const MANUAL_VAZIO: Manual = { atualizadoEm: null, partidas: {}, sorteios: {} };

const SITUACOES: readonly Situacao[] = ["agendado", "ao-vivo", "encerrado", "adiado", "wo"];
const CAMPOS: readonly (keyof Lancamento)[] = [
  "situacao",
  "gols",
  "penaltis",
  "cartoes",
  "inicio",
  "sede",
  "canais",
];

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const ehPar = (valor: unknown): valor is [number, number] =>
  Array.isArray(valor) &&
  valor.length === 2 &&
  valor.every((item) => Number.isInteger(item) && item >= 0 && item <= 99);

const ehInstante = (valor: unknown): valor is string =>
  typeof valor === "string" &&
  !Number.isNaN(Date.parse(valor)) &&
  new Date(valor).toISOString() === valor;

/** O primeiro defeito de um lançamento, ou nulo se ele vale. */
const defeitoDoLancamento = (
  valor: unknown,
  { fase }: Pick<Partida, "fase">,
  { sedes }: Pick<Acervo, "sedes">,
): string | null => {
  if (!ehObjeto(valor)) return "não é um objeto";
  const estranho = Object.keys(valor).find((campo) => !CAMPOS.some((item) => item === campo));
  if (estranho) return `campo desconhecido: ${estranho}`;

  const { situacao, gols, penaltis, cartoes, inicio, sede, canais } = valor;
  if (situacao !== undefined && !SITUACOES.some((item) => item === situacao))
    return "situação desconhecida";
  if (gols !== undefined && !ehPar(gols)) return "placar inválido";
  if (gols && situacao !== "ao-vivo" && situacao !== "encerrado" && situacao !== "wo")
    return "placar em jogo que não começou";
  if (!gols && (situacao === "ao-vivo" || situacao === "encerrado")) return "falta o placar";
  if (situacao === "wo" && ehPar(gols) && gols[0] === gols[1]) return "W.O. não termina empatado";
  const empate = ehPar(gols) && gols[0] === gols[1];
  if (penaltis !== undefined) {
    if (fase === "grupos") return "a fase de grupos não tem pênaltis";
    if (!ehPar(penaltis)) return "pênaltis inválidos";
    if (!empate) return "pênaltis só decidem empate";
    if (situacao === "encerrado" && penaltis[0] === penaltis[1])
      return "a disputa de pênaltis não termina empatada";
  } else if (fase !== "grupos" && situacao === "encerrado" && empate)
    return "faltam os pênaltis do empate";
  if (cartoes !== undefined) {
    // Sem situação lançada, os cartões completam o placar que veio do ESPN.
    if (!gols && situacao !== undefined) return "cartões em jogo sem placar";
    if (!ehObjeto(cartoes) || !ehPar(cartoes.vermelhos) || !ehPar(cartoes.amarelos))
      return "cartões inválidos";
  }
  if (inicio !== undefined && !ehInstante(inicio)) return "horário inválido";
  if (sede !== undefined && !sedes.some((item) => item.id === sede)) return "sede desconhecida";
  if (canais !== undefined) {
    if (!Array.isArray(canais) || !canais.every((item) => CANAIS.some((canal) => canal === item)))
      return "canal desconhecido";
    if (new Set(canais).size !== canais.length) return "canal repetido";
  }
  return null;
};

const defeitoDoSorteio = (
  numero: string,
  valor: unknown,
  { grupos }: Pick<Acervo, "grupos">,
): string | null => {
  const grupo = grupos.find((item) => String(item.numero) === numero);
  if (!grupo) return "grupo inexistente";
  if (!Array.isArray(valor) || valor.length < 2) return "informe ao menos dois clubes";
  if (!valor.every((clube) => grupo.clubes.includes(clube))) return "clube de fora do grupo";
  if (new Set(valor).size !== valor.length) return "clube repetido";
  return null;
};

export interface Leitura {
  manual: Manual;
  problemas: string[];
}

export const lerManual = (bruto: unknown, acervo: Acervo): Leitura => {
  if (!ehObjeto(bruto) || !ehObjeto(bruto.partidas) || !ehObjeto(bruto.sorteios))
    return { manual: MANUAL_VAZIO, problemas: ["o arquivo não tem o formato esperado"] };

  const problemas: string[] = [];
  const aceitar = (
    entradas: Record<string, unknown>,
    rotulo: string,
    defeito: (chave: string, valor: unknown) => string | null,
  ) =>
    Object.fromEntries(
      Object.entries(entradas).filter(([chave, valor]) => {
        const motivo = defeito(chave, valor);
        if (motivo) problemas.push(`${rotulo} ${chave}: ${motivo}`);
        return !motivo;
      }),
    );

  const partidas = aceitar(bruto.partidas, "partida", (id, valor) => {
    const partida = acervo.partidas.find((item) => item.id === id);
    return partida ? defeitoDoLancamento(valor, partida, acervo) : "partida inexistente";
  });
  const sorteios = aceitar(bruto.sorteios, "sorteio do grupo", (numero, valor) =>
    defeitoDoSorteio(numero, valor, acervo),
  );
  return {
    // Os filtros acima acabaram de provar os dois formatos.
    manual: {
      atualizadoEm: ehInstante(bruto.atualizadoEm) ? bruto.atualizadoEm : null,
      partidas: partidas as Manual["partidas"],
      sorteios: sorteios as Manual["sorteios"],
    },
    problemas,
  };
};

/**
 * A tabela, já com os placares do ESPN, e os lançamentos por cima. Não cria nem remove jogos.
 * Quem lança a situação responde pelo placar inteiro: nada do ESPN se mistura a ele.
 */
export const aplicarManual = (partidas: Partida[], { partidas: lancados }: Manual): Partida[] =>
  partidas.map((partida) => {
    const lancamento = lancados[partida.id];
    if (!lancamento) return partida;
    if (lancamento.situacao) {
      const { penaltis: _penaltis, cartoes: _cartoes, ...resto } = partida;
      return { ...resto, gols: null, ...lancamento };
    }
    // Nova data para um jogo adiado: ele volta à agenda.
    const remarcado = lancamento.inicio && partida.situacao === "adiado";
    return { ...partida, ...(remarcado && { situacao: "agendado" }), ...lancamento };
  });
