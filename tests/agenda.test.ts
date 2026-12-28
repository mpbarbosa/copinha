import assert from "node:assert/strict";
import { test } from "node:test";

import {
  dataEHora,
  diaDaSemana,
  diaDe,
  diaPadrao,
  diaPorExtenso,
  diasComJogos,
  filtrarJogos,
  horaDe,
  jogosDoClube,
  jogosDoDia,
  jogosDoGrupo,
  proximosJogos,
  SEM_FILTROS,
  semInformacao,
} from "@/agenda-core";
import { clubeCorresponde, textoCorresponde } from "@/clube-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";
import { instanteDeBrasilia } from "@/tabela-core";

const { partidas, clubes } = ACERVO;
const em = (dia: string, hora: string): Date => new Date(instanteDeBrasilia(dia, hora));
const achar = (id: string): Partida => partidas.find((partida) => partida.id === id)!;

test("o jogo das 21h fica no dia de Brasília, não no de UTC", () => {
  assert.equal(diaDe("2027-01-06T00:00:00.000Z"), "2027-01-05");
  assert.equal(horaDe("2027-01-06T00:00:00.000Z"), "21:00");
  assert.equal(horaDe(null), "A definir");
});

test("datas por extenso não escorregam um dia", () => {
  assert.equal(diaPorExtenso("2027-01-02"), "sábado, 2 de janeiro");
  assert.equal(diaDaSemana("2027-01-02"), "sáb");
});

test("os dias somam os 192 jogos, de 2 a 11 de janeiro", () => {
  const dias = diasComJogos(partidas);
  assert.equal(dias.length, 10);
  assert.equal(dias.flatMap((dia) => jogosDoDia(partidas, dia)).length, 192);
  for (const dia of dias) {
    const inicios = jogosDoDia(partidas, dia).map((partida) => partida.inicio!);
    assert.deepEqual(inicios, [...inicios].sort());
  }
});

test("todo clube tem 3 jogos e todo grupo tem 6", () => {
  for (const { id } of clubes) assert.equal(jogosDoClube(partidas, id).length, 3, id);
  for (const { numero } of ACERVO.grupos) assert.equal(jogosDoGrupo(partidas, numero).length, 6);
});

test("dia padrão: o primeiro antes, hoje durante, o último depois", () => {
  assert.equal(diaPadrao(partidas, em("2026-12-27", "10:00")), "2027-01-02");
  assert.equal(diaPadrao(partidas, em("2027-01-05", "23:30")), "2027-01-05");
  assert.equal(diaPadrao(partidas, em("2027-01-14", "10:00")), "2027-01-11");
  assert.equal(diaPadrao([], em("2027-01-05", "10:00")), null);
});

test("próximos jogos mantêm o que está em andamento e passam ao dia seguinte", () => {
  const durante = proximosJogos(partidas, em("2027-01-03", "12:30"))!;
  assert.equal(durante.dia, "2027-01-03");
  assert.ok(durante.jogos.some((partida) => partida.inicio === instanteDeBrasilia("2027-01-03", "11:00")));

  const depois = proximosJogos(partidas, em("2027-01-03", "13:00"))!;
  assert.ok(depois.jogos.every((partida) => partida.inicio! > instanteDeBrasilia("2027-01-03", "11:00")));

  assert.equal(proximosJogos(partidas, em("2027-01-03", "23:59"))!.dia, "2027-01-04");
  assert.equal(proximosJogos(partidas, em("2027-01-12", "10:00")), null);
});

test("jogo encerrado sai dos próximos; jogo ao vivo fica, mesmo atrasado", () => {
  const jogo = achar("g08-1");
  const tarde = new Date(Date.parse(jogo.inicio!) + 3 * 60 * 60 * 1000);
  const cedo = new Date(Date.parse(jogo.inicio!) + 60 * 60 * 1000);
  assert.equal(proximosJogos([{ ...jogo, situacao: "ao-vivo" }], tarde)?.jogos.length, 1);
  assert.equal(proximosJogos([{ ...jogo, situacao: "encerrado" }], cedo), null);
});

test("depois da hora marcada, um jogo sem dados não se diz agendado", () => {
  const jogo = achar("g08-1");
  const inicio = Date.parse(jogo.inicio!);
  assert.equal(semInformacao(jogo, new Date(inicio - 1)), false);
  assert.equal(semInformacao(jogo, new Date(inicio)), true);
  assert.equal(semInformacao({ ...jogo, situacao: "encerrado" }, new Date(inicio)), false);
});

test("filtros de clube, cidade e canal se somam", () => {
  const filtrar = (parte: object) => filtrarJogos(partidas, { ...SEM_FILTROS, ...parte }, ACERVO);
  assert.equal(filtrar({}).length, 192 + 63);
  assert.equal(filtrar({ clube: "corinthians" }).length, 3);
  assert.equal(filtrar({ cidade: "São Paulo" }).length, 30);
  assert.equal(filtrar({ canal: "cazetv" }).length, 18);
  assert.equal(filtrar({ clube: "corinthians", canal: "cazetv" }).length, 1);
  assert.equal(filtrar({ clube: "corinthians", cidade: "Franca" }).length, 0);
});

test("a busca ignora acento e caixa e casa início de palavra", () => {
  const buscar = (termo: string) =>
    clubes.filter((clube) => clubeCorresponde(clube, termo)).map((clube) => clube.id);
  assert.deepEqual(buscar("SAO JOSE").sort(), ["sao-jose-rs", "sao-jose-sp"]);
  assert.deepEqual(buscar("jaú"), ["xv-de-jau"]);
  assert.deepEqual(buscar("america").length, 4);
  assert.deepEqual(buscar("america mg"), ["america-mg"]);
  assert.deepEqual(buscar("rinthians"), []);
  assert.equal(buscar("  ").length, 128);
  assert.equal(textoCorresponde("Grupo 3 Franca", "grupo 3"), true);
});

test("data e hora saem no fuso de Brasília", () => {
  assert.equal(dataEHora("2027-01-06T00:30:00Z"), "05/01/2027, 21:30");
});
