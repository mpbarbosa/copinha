import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { jogosDaSede } from "@/agenda-core";
import {
  alturaDoMapa,
  LARGURA_DO_MAPA,
  noRecorte,
  projetar,
  RECORTES,
  sedeMaisPerto,
  tracado,
} from "@/mapa-core";
import { ACERVO } from "@/src/data/acervo";
import contornos from "@/src/data/mapa-sp.json";
import type { Sede } from "@/src/types";

const { estado, capital } = RECORTES;
const sede = (id: string): Sede => ACERVO.sedes.find((item) => item.id === id)!;

/** Cruza uma semirreta com o contorno: número ímpar de cruzamentos é dentro. */
const dentro = ({ posicao: { longitude: x, latitude: y } }: Sede, contorno: number[][]): boolean =>
  contorno.reduce((sim, [x1, y1], i) => {
    const [x2, y2] = contorno.at(i - 1) as [number, number];
    const cruza = y1! > y !== y2 > y && x < ((x2 - x1!) * (y - y1!)) / (y2 - y1!) + x1!;
    return cruza ? !sim : sim;
  }, false);

test("o recorte vai de canto a canto do desenho", () => {
  assert.deepEqual(projetar(estado.oeste, estado.norte, estado), [0, 0]);
  const [x, y] = projetar(estado.leste, estado.sul, estado);
  assert.ok(Math.abs(x - LARGURA_DO_MAPA) < 1e-6);
  assert.ok(Math.abs(y - alturaDoMapa(estado)) < 1);
});

test("toda sede fica dentro do estado, e cada uma no seu lugar", () => {
  for (const item of ACERVO.sedes) {
    assert.ok(noRecorte(item, estado), item.id);
    assert.ok(dentro(item, contornos.estado), item.id);
  }
  const lugares = ACERVO.sedes.map(({ posicao }) => `${posicao.latitude} ${posicao.longitude}`);
  assert.equal(new Set(lugares).size, 32);
});

test("na Grande São Paulo, cada sede cai no contorno do seu município", () => {
  const daCapital = ACERVO.sedes.filter((item) => noRecorte(item, capital));
  assert.equal(daCapital.length, 13);
  for (const item of daCapital) {
    const contorno = (contornos.capital as Record<string, number[][]>)[item.cidade];
    assert.ok(contorno && dentro(item, contorno), item.id);
  }
});

test("o contorno do estado cabe no desenho", () => {
  for (const [longitude, latitude] of contornos.estado) {
    assert.ok(longitude! > estado.oeste && longitude! < estado.leste, String(longitude));
    assert.ok(latitude! > estado.sul && latitude! < estado.norte, String(latitude));
  }
  assert.match(tracado(contornos.estado, estado), /^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+Z$/);
});

test("o script de extração usa o mesmo recorte", () => {
  const script = readFileSync("scripts/extrair-mapa.py", "utf8");
  const valores = script.match(/^RECORTE = \((.+)\)$/m)![1]!.split(",").map(Number);
  assert.deepEqual(valores, [capital.oeste, capital.sul, capital.leste, capital.norte]);
});

test("o toque escolhe a sede mais próxima", () => {
  const [x, y] = projetar(sede("franca").posicao.longitude, sede("franca").posicao.latitude, estado);
  assert.equal(sedeMaisPerto(ACERVO.sedes, [x + 1, y - 1], estado)?.id, "franca");
  assert.equal(sedeMaisPerto(ACERVO.sedes, [0, 0], estado)?.id, "presidente-prudente");
  assert.equal(sedeMaisPerto([], [0, 0], estado), null);
});

test("cada sede tem os seis jogos do seu grupo, e um jogo transferido vai com ela", () => {
  for (const { numero, sede: id } of ACERVO.grupos) {
    const jogos = jogosDaSede(ACERVO.partidas, id);
    assert.equal(jogos.length, 6, id);
    assert.ok(jogos.every(({ grupo }) => grupo === numero), id);
  }
  const transferida = ACERVO.partidas.map((partida) =>
    partida.id === "g08-1" ? { ...partida, sede: "franca" } : partida,
  );
  assert.equal(jogosDaSede(transferida, "sorocaba").length, 5);
  assert.equal(jogosDaSede(transferida, "franca").length, 7);
});
