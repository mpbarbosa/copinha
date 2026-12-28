import assert from "node:assert/strict";
import { test } from "node:test";

import { momento } from "@/agenda-core";
import { marcarDesatualizadas, marcarSemContato, semContato } from "@/atualidade-core";
import { ACERVO } from "@/src/data/acervo";
import type { Lancamento, Partida } from "@/src/types";
import { instanteDeBrasilia } from "@/tabela-core";

const em = (dia: string, hora: string) => new Date(instanteDeBrasilia(dia, hora));
const com = (mudancas: Record<string, Partial<Partida>>): Partida[] =>
  ACERVO.partidas.map((partida) => ({ ...partida, ...mudancas[partida.id] }));
const VIVO: Partial<Partida> = { situacao: "ao-vivo", gols: [1, 0] };

// g08-2: 3/1 às 11h.
const marca = (agora: Date, visto?: Date, lancamento?: Lancamento, jogo = VIVO) =>
  marcarDesatualizadas(
    com({ "g08-2": jogo }),
    { vistos: visto ? { "g08-2": visto.toISOString() } : {} },
    { partidas: lancamento ? { "g08-2": lancamento } : {} },
    agora,
  ).find(({ id }) => id === "g08-2")!.desatualizada;

test("o placar do ESPN envelhece três minutos depois da última confirmação", () => {
  const visto = em("2027-01-03", "11:40");
  assert.equal(marca(em("2027-01-03", "11:43"), visto), undefined);
  assert.deepEqual(marca(new Date(visto.getTime() + 180_001), visto), { desde: visto.toISOString() });
  assert.deepEqual(marca(em("2027-01-03", "11:43")), { desde: null });
});

test("lançado à mão, só envelhece quando o jogo já teria acabado", () => {
  const lancado: Lancamento = { situacao: "ao-vivo", gols: [1, 0] };
  assert.equal(marca(em("2027-01-03", "14:00"), undefined, lancado), undefined);
  assert.deepEqual(marca(em("2027-01-03", "14:01"), undefined, lancado), { desde: null });
  // Lançar só a sede não tira o ESPN da conta.
  assert.deepEqual(marca(em("2027-01-03", "11:43"), undefined, { sede: "franca" }), { desde: null });
});

test("três horas depois do início, nem a confirmação do ESPN salva o ao vivo", () => {
  const agora = em("2027-01-03", "14:01");
  assert.deepEqual(marca(agora, agora), { desde: agora.toISOString() });
});

test("jogo encerrado ou por começar nunca é marcado", () => {
  for (const jogo of [{ situacao: "encerrado", gols: [1, 0] }, {}] as Partial<Partida>[])
    assert.equal(marca(em("2027-01-20", "12:00"), undefined, undefined, jogo), undefined);
});

test("o navegador só perde o contato depois de falhar por três minutos", () => {
  assert.equal(semContato({ respondeu: null, falhou: null }), false);
  assert.equal(semContato({ respondeu: null, falhou: 1 }), true);
  assert.equal(semContato({ respondeu: 0, falhou: 180_000 }), false);
  assert.equal(semContato({ respondeu: 0, falhou: 180_001 }), true);

  const partidas = com({ "g08-1": { situacao: "encerrado", gols: [0, 0] }, "g08-2": VIVO });
  assert.equal(marcarSemContato(partidas, { respondeu: 5, falhou: null }), partidas);
  const marcadas = marcarSemContato(partidas, { respondeu: 0, falhou: 200_000 }).filter(
    ({ desatualizada }) => desatualizada,
  );
  assert.deepEqual(marcadas.map(({ id }) => id), ["g08-2"]);
});

test("na tela Ao vivo, cada jogo do dia fica em um lugar só", () => {
  const partidas = com({
    "g08-1": { situacao: "encerrado", gols: [2, 1] },
    "g08-2": VIVO,
    "g07-1": { situacao: "adiado" },
  });
  const agora = em("2027-01-03", "11:30");
  const { emAndamento, semPlacar, aSeguir, encerrados } = momento(partidas, agora);
  assert.deepEqual(emAndamento.map(({ id }) => id), ["g08-2"]);
  assert.deepEqual(encerrados.map(({ id }) => id), ["g08-1"]);
  assert.equal(aSeguir?.dia, "2027-01-03");
  assert.ok(semPlacar.length > 0);
  for (const { inicio } of semPlacar) assert.ok(Date.parse(inicio!) <= agora.getTime());
  for (const { inicio } of aSeguir!.jogos) assert.ok(Date.parse(inicio!) > agora.getTime());
  const ids = [emAndamento, semPlacar, aSeguir!.jogos, encerrados].flat().map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.includes("g07-1"));
});

test("fora do horário, a tela Ao vivo mostra o próximo dia; depois da agenda, nada", () => {
  assert.equal(momento(ACERVO.partidas, em("2026-12-28", "12:00")).aSeguir?.dia, "2027-01-02");
  assert.deepEqual(momento(ACERVO.partidas, em("2027-01-20", "12:00")), {
    emAndamento: [], semPlacar: [], aSeguir: null, encerrados: [],
  });
});
