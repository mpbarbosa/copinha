import assert from "node:assert/strict";
import { test } from "node:test";

import { etapaDe, numerosDoTorneio } from "@/agenda-core";
import { campanhaDoClube } from "@/campanha-core";
import type { Fase, Partida } from "@/src/types";

const jogo = (fase: Fase, gols: [number, number] | null, mais: Partial<Partida> = {}): Partida => ({
  id: `mm-${fase}`,
  fase,
  inicio: null,
  sede: null,
  mandante: { tipo: "clube", clube: "santos" },
  visitante: { tipo: "clube", clube: "avai" },
  situacao: gols ? "encerrado" : "agendado",
  gols,
  canais: [],
  ...mais,
});

test("no grupo, só diz o que está decidido", () => {
  assert.equal(campanhaDoClube("santos", "em-disputa", []), null);
  assert.equal(campanhaDoClube("santos", "classificado", [])?.texto, "Classificado");
  assert.deepEqual(campanhaDoClube("santos", "eliminado", []), {
    texto: "Eliminado na fase de grupos",
    tom: "eliminado",
  });
});

test("no mata-mata, diz a fase em que o clube está ou caiu", () => {
  const partidas = [jogo("fase2", [1, 0]), jogo("oitavas", null)];
  assert.equal(
    campanhaDoClube("santos", "classificado", partidas)?.texto,
    "Classificado: está nas oitavas de final",
  );
  assert.equal(campanhaDoClube("avai", "classificado", partidas)?.texto, "Eliminado na 2ª fase");
});

test("pênaltis decidem campeão e vice; sem eles, ninguém caiu", () => {
  const empate = jogo("final", [1, 1]);
  assert.equal(campanhaDoClube("avai", "classificado", [empate])?.tom, "segue");
  const decidida = [{ ...empate, penaltis: [3, 4] as [number, number] }];
  assert.equal(campanhaDoClube("avai", "classificado", decidida)?.tom, "campeao");
  assert.equal(campanhaDoClube("santos", "classificado", decidida)?.texto, "Vice-campeão");
});

test("números: gols só de jogos encerrados, e média só quando há resultado", () => {
  const partidas = [
    jogo("fase2", [2, 1]),
    jogo("fase3", [5, 0], { situacao: "ao-vivo" }),
    jogo("oitavas", null, { situacao: "wo" }),
    jogo("quartas", null, { situacao: "adiado" }),
  ];
  assert.deepEqual(numerosDoTorneio(partidas), {
    porEtapa: { agendados: 1, "ao-vivo": 1, encerrados: 2 },
    gols: 3,
    golsPorJogo: 3,
  });
  assert.equal(numerosDoTorneio([jogo("final", null)]).golsPorJogo, null);
  assert.equal(etapaDe({ situacao: "adiado" }), "agendados");
});
