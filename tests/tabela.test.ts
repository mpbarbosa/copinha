import assert from "node:assert/strict";
import { test } from "node:test";

import { CLUBES } from "@/src/data/clubes";
import { SEDES } from "@/src/data/sedes";
import { GRUPOS, PARTIDAS } from "@/src/data/tabela";
import bruta from "@/src/data/tabela-fpf.json";
import type { Partida, Vaga } from "@/src/types";
import { instanteDeBrasilia, montarTabela } from "@/tabela-core";

const clubeDa = (vaga: Vaga): string => {
  assert.equal(vaga.tipo, "clube");
  return (vaga as Extract<Vaga, { tipo: "clube" }>).clube;
};
const doGrupo = (numero: number): Partida[] => PARTIDAS.filter((p) => p.grupo === numero);
const unicos = (valores: unknown[]): number => new Set(valores).size;

test("são 128 clubes, 32 grupos de 4 e 192 jogos", () => {
  assert.equal(CLUBES.length, 128);
  assert.equal(GRUPOS.length, 32);
  assert.equal(PARTIDAS.length, 192);
  for (const grupo of GRUPOS) assert.equal(grupo.clubes.length, 4, `grupo ${grupo.numero}`);
});

test("cada clube está em exatamente um grupo", () => {
  const nosGrupos = GRUPOS.flatMap((grupo) => grupo.clubes);
  assert.equal(unicos(nosGrupos), 128);
  assert.deepEqual([...nosGrupos].sort(), CLUBES.map((clube) => clube.id).sort());
});

test("identificadores são únicos e servem de endereço", () => {
  for (const ids of [CLUBES, SEDES, PARTIDAS].map((lista) => lista.map((item) => item.id))) {
    assert.equal(unicos(ids), ids.length);
    for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

test("dois clubes nunca aparecem com o mesmo nome e UF", () => {
  assert.equal(unicos(CLUBES.map((clube) => `${clube.nome}/${clube.uf}`)), 128);
});

test("em cada grupo, cada par se enfrenta uma única vez", () => {
  for (const { numero } of GRUPOS) {
    const pares = doGrupo(numero).map((p) =>
      [clubeDa(p.mandante), clubeDa(p.visitante)].sort().join(" x "),
    );
    assert.equal(pares.length, 6, `grupo ${numero}`);
    assert.equal(unicos(pares), 6, `grupo ${numero}`);
  }
});

test("nenhum clube joga duas vezes no mesmo dia, e cada rodada reúne os quatro", () => {
  for (const { numero } of GRUPOS) {
    const jogos = doGrupo(numero);
    for (let i = 0; i < 6; i += 2) {
      const rodada = jogos.slice(i, i + 2);
      assert.equal(unicos(rodada.flatMap((p) => [clubeDa(p.mandante), clubeDa(p.visitante)])), 4);
    }
    const dias = jogos.map((p) => bruta[numero - 1].jogos.find((j) => j.numero === p.numeroFpf)!.data);
    assert.equal(unicos(dias), 3, `grupo ${numero}`);
  }
});

test("a 1ª fase vai de 2 a 11 de janeiro", () => {
  const dias = bruta.flatMap((grupo) => grupo.jogos.map((jogo) => jogo.data)).sort();
  assert.equal(dias[0], "2027-01-02");
  assert.equal(dias.at(-1), "2027-01-11");
});

test("no mesmo estádio, um jogo começa ao menos duas horas depois do outro", () => {
  for (const { numero } of GRUPOS) {
    const inicios = doGrupo(numero).map((p) => Date.parse(p.inicio!)).sort((a, b) => a - b);
    for (let i = 1; i < inicios.length; i += 1) {
      assert.ok(inicios[i] - inicios[i - 1] >= 2 * 60 * 60 * 1000, `grupo ${numero}`);
    }
  }
});

test("jogos conferidos com a imprensa: abertura e estreias dos grandes", () => {
  const esperados = [
    ["america-sp", "athletic", "2027-01-02", "12:45"],
    ["corinthians", "cerrado", "2027-01-03", "11:00"],
    ["santos", "itabaiana", "2027-01-03", "19:00"],
    ["sao-paulo", "quixada", "2027-01-04", "19:00"],
    ["cruzeiro", "treze", "2027-01-05", "15:00"],
    ["palmeiras", "pinheiro", "2027-01-05", "21:00"],
  ];
  for (const [mandante, visitante, data, hora] of esperados) {
    const jogo = PARTIDAS.find(
      (p) => clubeDa(p.mandante) === mandante && clubeDa(p.visitante) === visitante,
    );
    assert.equal(jogo?.inicio, instanteDeBrasilia(data, hora), `${mandante} x ${visitante}`);
  }
});

test("horário de Brasília vira UTC, inclusive na virada do dia", () => {
  assert.equal(instanteDeBrasilia("2027-01-05", "21:00"), "2027-01-06T00:00:00.000Z");
  assert.throws(() => instanteDeBrasilia("2027-13-05", "21:00"), /Data inválida/);
});

test("a montagem recusa clube, canal ou sede desconhecidos", () => {
  const alterada = (mudar: (copia: typeof bruta) => void) => {
    const copia = structuredClone(bruta);
    mudar(copia);
    return () => montarTabela(copia, CLUBES, SEDES);
  };
  assert.throws(alterada((t) => (t[0].jogos[0].mandante = "CLUBE NOVO SP")), /Clube sem cadastro/);
  assert.throws(alterada((t) => (t[0].jogos[0].canal = "outro")), /Canal desconhecido/);
  assert.throws(alterada((t) => (t[0].estadio = "Outro")), /Sede do grupo 1 não confere/);
});
