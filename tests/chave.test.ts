import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CHAVE,
  idDoMataMata,
  idsDaVista,
  proximaNaChave,
  resolverChave,
  setorDoGrupo,
  vencedorDe,
  vistaDaPartida,
  VISTAS,
} from "@/chave-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida, Vaga } from "@/src/types";

/** Artigos 5º a 10, copiados do PDF da FPF. "V01" é o vencedor da partida 01. */
const REGULAMENTO = [
  "01: 1º G01 x 2º G02",
  "02: 1º G02 x 2º G01",
  "03: 1º G03 x 2º G04",
  "04: 1º G04 x 2º G03",
  "05: 1º G05 x 2º G06",
  "06: 1º G06 x 2º G05",
  "07: 1º G07 x 2º G08",
  "08: 1º G08 x 2º G07",
  "09: 1º G09 x 2º G10",
  "10: 1º G10 x 2º G09",
  "11: 1º G11 x 2º G12",
  "12: 1º G12 x 2º G11",
  "13: 1º G13 x 2º G14",
  "14: 1º G14 x 2º G13",
  "15: 1º G15 x 2º G16",
  "16: 1º G16 x 2º G15",
  "17: 1º G17 x 2º G18",
  "18: 1º G18 x 2º G17",
  "19: 1º G19 x 2º G20",
  "20: 1º G20 x 2º G19",
  "21: 1º G21 x 2º G22",
  "22: 1º G22 x 2º G21",
  "23: 1º G23 x 2º G24",
  "24: 1º G24 x 2º G23",
  "25: 1º G25 x 2º G26",
  "26: 1º G26 x 2º G25",
  "27: 1º G27 x 2º G28",
  "28: 1º G28 x 2º G27",
  "29: 1º G29 x 2º G30",
  "30: 1º G30 x 2º G29",
  "31: 1º G31 x 2º G32",
  "32: 1º G32 x 2º G31",
  "33: V01 x V02",
  "34: V03 x V04",
  "35: V05 x V06",
  "36: V07 x V08",
  "37: V09 x V10",
  "38: V11 x V12",
  "39: V13 x V14",
  "40: V15 x V16",
  "41: V17 x V18",
  "42: V19 x V20",
  "43: V21 x V22",
  "44: V23 x V24",
  "45: V25 x V26",
  "46: V27 x V28",
  "47: V29 x V30",
  "48: V31 x V32",
  "49: V33 x V34",
  "50: V35 x V36",
  "51: V37 x V38",
  "52: V39 x V40",
  "53: V41 x V42",
  "54: V43 x V44",
  "55: V45 x V46",
  "56: V47 x V48",
  "57: V49 x V50",
  "58: V51 x V52",
  "59: V53 x V54",
  "60: V55 x V56",
  "61: V57 x V58",
  "62: V59 x V60",
  "63: V61 x V62",
];

const escrever = (vaga: Vaga): string => {
  if (vaga.tipo === "grupo") return `${vaga.posicao}º G${String(vaga.grupo).padStart(2, "0")}`;
  return vaga.tipo === "vencedor" ? vaga.partida.replace("mm-", "V") : vaga.clube;
};

test("os 63 cruzamentos são os do regulamento, um a um", () => {
  assert.deepEqual(
    CHAVE.map(
      ({ id, mandante, visitante }) =>
        `${id.replace("mm-", "")}: ${escrever(mandante)} x ${escrever(visitante)}`,
    ),
    REGULAMENTO,
  );
});

test("cada fase tem o número certo de partidas", () => {
  const fases = [...new Set(CHAVE.map(({ fase }) => fase))];
  assert.deepEqual(
    fases.map((fase) => [fase, CHAVE.filter((partida) => partida.fase === fase).length]),
    [["fase2", 32], ["fase3", 16], ["oitavas", 8], ["quartas", 4], ["semi", 2], ["final", 1]],
  );
});

const jogo = (mudancas: Partial<Partida>): Partida => ({
  ...CHAVE[0]!,
  mandante: { tipo: "clube", clube: "a" },
  visitante: { tipo: "clube", clube: "b" },
  situacao: "encerrado",
  gols: [1, 0],
  ...mudancas,
});

test("o classificado vem dos gols ou dos pênaltis, e nunca de palpite", () => {
  assert.equal(vencedorDe(jogo({})), "a");
  assert.equal(vencedorDe(jogo({ gols: [0, 2] })), "b");
  assert.equal(vencedorDe(jogo({ gols: [2, 2], penaltis: [2, 4] })), "b");
  assert.equal(vencedorDe(jogo({ situacao: "wo", gols: [3, 0] })), "a");
  // Os pênaltis só decidem empate.
  assert.equal(vencedorDe(jogo({ gols: [2, 1], penaltis: [2, 4] })), "a");
  for (const incerto of [
    { gols: [0, 0] },
    { gols: [0, 0], penaltis: [3, 3] },
    { situacao: "ao-vivo" },
    { situacao: "wo", gols: null },
    { mandante: CHAVE[0]!.mandante },
  ] as Partial<Partida>[])
    assert.equal(vencedorDe(jogo(incerto)), null, JSON.stringify(incerto));
});

const GRUPO_1 = ACERVO.grupos[0]!;
const [A, B, C, D] = GRUPO_1.clubes as [string, string, string, string];

/** Aplica os placares do grupo 1, escritos do lado do primeiro clube. */
const com = (placares: [string, string, number, number][], extras: Partial<Partida> = {}) =>
  ACERVO.partidas.map((partida) => {
    const { mandante, visitante } = partida;
    if (mandante.tipo !== "clube" || visitante.tipo !== "clube") return partida;
    for (const [x, y, gx, gy] of placares) {
      const normal = mandante.clube === x && visitante.clube === y;
      if (!normal && !(mandante.clube === y && visitante.clube === x)) continue;
      const gols: [number, number] = normal ? [gx, gy] : [gy, gx];
      return { ...partida, situacao: "encerrado" as const, gols, ...extras };
    }
    return partida;
  });
const resolver = (partidas: Partida[], sorteios = {}, chave = CHAVE) => {
  const { partidas: resolvidas, provisorios } = resolverChave(
    [...partidas.filter(({ fase }) => fase === "grupos"), ...chave],
    ACERVO.grupos,
    sorteios,
  );
  const de = (numero: number) => resolvidas.find(({ id }) => id === idDoMataMata(numero))!;
  return { resolvidas, provisorios, de };
};

test("antes dos jogos, nenhuma vaga tem clube, nem provisório", () => {
  const { resolvidas, provisorios } = resolver(ACERVO.partidas);
  assert.deepEqual(resolvidas, ACERVO.partidas);
  assert.deepEqual(provisorios, {});
});

test("com o grupo em andamento, o clube é provisório; só vira definitivo quando é certo", () => {
  const primeira = resolver(com([[A, B, 2, 0], [C, D, 1, 0]]));
  assert.deepEqual(primeira.provisorios, { "mm-01": { mandante: A }, "mm-02": { visitante: C } });
  assert.deepEqual(primeira.de(1).mandante, CHAVE[0]!.mandante);

  // `A` já é o 1º com um jogo por fazer; o 2º lugar segue aberto.
  const segunda = resolver(
    com([[A, B, 2, 0], [C, D, 0, 0], [A, C, 1, 0], [B, D, 0, 0]]),
  );
  assert.deepEqual(segunda.de(1).mandante, { tipo: "clube", clube: A });
  assert.deepEqual(segunda.de(2).visitante, CHAVE[1]!.visitante);
});

test("empate sem cartões ou sorteio não ocupa vaga; o sorteio resolve", () => {
  const zero: [string, string, number, number][] = [
    [A, B, 0, 0], [A, C, 0, 0], [A, D, 0, 0], [B, C, 0, 0], [B, D, 0, 0], [C, D, 0, 0],
  ];
  const pendente = resolver(com(zero));
  assert.deepEqual(pendente.provisorios, {});
  assert.deepEqual(pendente.de(1).mandante, CHAVE[0]!.mandante);

  const cartoes = { vermelhos: [0, 0], amarelos: [0, 0] } satisfies Partida["cartoes"];
  const sorteado = resolver(com(zero, { cartoes }), { 1: [D, C, B, A] });
  assert.deepEqual(sorteado.de(1).mandante, { tipo: "clube", clube: D });
  assert.deepEqual(sorteado.de(2).visitante, { tipo: "clube", clube: C });
});

test("mantém placar, data e sede, e só avança quem tem o jogo decidido", () => {
  const chave = CHAVE.map((partida) => {
    if (partida.id === idDoMataMata(1))
      return jogo({ id: partida.id, inicio: "2027-01-12T18:00:00.000Z", sede: "franca" });
    return partida.id === idDoMataMata(2)
      ? jogo({ id: partida.id, mandante: { tipo: "clube", clube: "c" }, gols: [1, 1] })
      : partida;
  });
  const { de } = resolver(ACERVO.partidas, {}, chave);
  assert.equal(de(1).sede, "franca");
  assert.deepEqual(de(33).mandante, { tipo: "clube", clube: "a" });
  assert.deepEqual(de(33).visitante, { tipo: "vencedor", partida: "mm-02" });
});

test("as nove vistas cobrem a chave sem repetir, e cada jogo leva ao da coluna seguinte", () => {
  const ids = VISTAS.flatMap((vista) => idsDaVista(vista).flat());
  assert.deepEqual([...ids].sort(), CHAVE.map(({ id }) => id));
  for (const vista of VISTAS) {
    const [quatro, dois, um] = idsDaVista(vista);
    assert.deepEqual(quatro!.map(proximaNaChave), [dois![0], dois![0], dois![1], dois![1]]);
    assert.deepEqual(dois!.map(proximaNaChave), [um![0], um![0]]);
    for (const id of [...quatro!, ...dois!, ...um!]) assert.equal(vistaDaPartida(id), vista);
  }
  assert.equal(proximaNaChave("mm-63"), null);
  // Os grupos de cada setor são os dos jogos dele.
  for (const { id, mandante, visitante } of CHAVE)
    for (const vaga of [mandante, visitante])
      if (vaga.tipo === "grupo") assert.equal(setorDoGrupo(vaga.grupo), vistaDaPartida(id));
});
