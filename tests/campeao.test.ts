import assert from "node:assert/strict";
import { test } from "node:test";

import { desfechoDoTorneio, retrospectoDoClube } from "@/campeao-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";

const base = (id: string, mais: Partial<Partida>): Partida => ({
  ...ACERVO.partidas.find((partida) => partida.id === id)!,
  mandante: { tipo: "clube", clube: "santos" },
  visitante: { tipo: "clube", clube: "avai" },
  situacao: "encerrado",
  ...mais,
});

test("antes de a final ter vencedor certo, não há campeão", () => {
  assert.equal(desfechoDoTorneio(ACERVO.partidas), null);
  assert.equal(desfechoDoTorneio([]), null);
  const semCerteza: Partial<Partida>[] = [
    { situacao: "agendado" },
    { situacao: "ao-vivo", gols: [3, 0] },
    { situacao: "adiado" },
    { gols: [1, 1] },
    { situacao: "wo", gols: null },
  ];
  for (const mais of semCerteza)
    assert.equal(desfechoDoTorneio([base("mm-63", mais)]), null, JSON.stringify(mais));
  // Vencer a semifinal não basta.
  assert.equal(desfechoDoTorneio([base("mm-61", { gols: [2, 0] })]), null);
});

test("a final aponta campeão e vice, no tempo normal ou nos pênaltis", () => {
  const ler = (mais: Partial<Partida>) => {
    const { campeao, vice } = desfechoDoTorneio([base("mm-63", mais)])!;
    return [campeao, vice];
  };
  assert.deepEqual(ler({ gols: [2, 1] }), ["santos", "avai"]);
  assert.deepEqual(ler({ gols: [0, 1] }), ["avai", "santos"]);
  assert.deepEqual(ler({ gols: [1, 1], penaltis: [3, 4] }), ["avai", "santos"]);
});

test("o retrospecto conta os dois lados do campo e pênaltis como empate", () => {
  const partidas = [
    base("g01-1", { gols: [2, 0] }),
    base("g01-2", { gols: [1, 1] }),
    base("g01-3", { gols: [0, 3] }),
    base("mm-01", {
      mandante: { tipo: "clube", clube: "avai" },
      visitante: { tipo: "clube", clube: "santos" },
      gols: [1, 4],
    }),
    base("mm-33", { gols: [0, 0], penaltis: [5, 4] }),
    base("mm-49", { gols: [9, 9], situacao: "ao-vivo" }),
    base("mm-57", { gols: null }),
  ];
  assert.deepEqual(retrospectoDoClube(partidas, "santos"), {
    jogos: 5, vitorias: 2, empates: 2, derrotas: 1, golsPro: 7, golsContra: 5, nosPenaltis: 1,
  });
  const { vitorias, derrotas, golsPro, nosPenaltis } = retrospectoDoClube(partidas, "avai");
  assert.deepEqual([vitorias, derrotas, golsPro, nosPenaltis], [1, 2, 5, 0]);
});
