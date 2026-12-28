import assert from "node:assert/strict";
import { test } from "node:test";

import { caminhoDoClube, type Caminho } from "@/caminho-core";
import { resolverChave } from "@/chave-core";
import { fraseDeEliminacao, nomeDosGrupos } from "@/pagina-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";

const grupoDe = (numero: number) => ACERVO.grupos[numero - 1]!;
const [A, B, C, D] = grupoDe(1).clubes as [string, string, string, string];

/** Encerra os jogos dos grupos: vence quem vem antes na lista do grupo. */
const encerrar = (numeros: number[], quais: (partida: Partida) => boolean = () => true) =>
  ACERVO.partidas.map((partida): Partida => {
    const { mandante, visitante, grupo } = partida;
    if (!grupo || !numeros.includes(grupo) || !quais(partida)) return partida;
    if (mandante.tipo !== "clube" || visitante.tipo !== "clube") return partida;
    const { clubes } = grupoDe(grupo);
    const casa = clubes.indexOf(mandante.clube) < clubes.indexOf(visitante.clube);
    return { ...partida, situacao: "encerrado", gols: casa ? [1, 0] : [0, 1] };
  });
/** Placares do mata-mata pelo `id`, na ordem mandante e visitante. */
const caminho = (clube: string, partidas: Partida[], placares: Record<string, [number, number]> = {}) => {
  const comPlacar = partidas.map((partida): Partida => {
    const gols = placares[partida.id];
    return gols ? { ...partida, situacao: "encerrado", gols } : partida;
  });
  const grupo = ACERVO.grupos.find(({ clubes }) => clubes.includes(clube))!;
  return caminhoDoClube(clube, grupo, resolverChave(comPlacar, ACERVO.grupos, {}).partidas);
};
const resumo = (resultado: Caminho) => {
  assert.equal(resultado.situacao, "possivel");
  return resultado.situacao === "possivel"
    ? resultado.passos.map(({ fase, opcoes }) => [
        fase,
        ...opcoes.map(({ partida, posicao, grupos, candidatos }) =>
          [partida.id, posicao, grupos.join("-"), candidatos?.join("+")].filter(Boolean).join(" "),
        ),
      ])
    : [];
};

test("antes dos jogos, há dois começos e um só caminho da 3ª fase em diante", () => {
  assert.deepEqual(resumo(caminho(A, ACERVO.partidas)), [
    ["fase2", "mm-01 1 2-2", "mm-02 2 2-2"],
    ["fase3", "mm-33 1-2"],
    ["oitavas", "mm-49 3-4"],
    ["quartas", "mm-57 5-8"],
    ["semi", "mm-61 9-16"],
    ["final", "mm-63 17-32"],
  ]);
  const ultimo = grupoDe(32).clubes[0]!;
  assert.deepEqual(resumo(caminho(ultimo, ACERVO.partidas)), [
    ["fase2", "mm-32 1 31-31", "mm-31 2 31-31"],
    ["fase3", "mm-48 31-32"],
    ["oitavas", "mm-56 29-30"],
    ["quartas", "mm-60 25-28"],
    ["semi", "mm-62 17-24"],
    ["final", "mm-63 1-16"],
  ]);
});

test("a posição que o clube não alcança mais some do caminho", () => {
  // Falta um jogo: A já é o 1º; B e C ainda disputam o 2º lugar; D está fora.
  const falta = (partida: Partida) =>
    ![B, C].every((id) => [partida.mandante, partida.visitante].some((vaga) => vaga.tipo === "clube" && vaga.clube === id));
  const partidas = encerrar([1], falta);
  assert.deepEqual(resumo(caminho(A, partidas))[0], ["fase2", "mm-01 2-2"]);
  for (const clube of [B, C])
    assert.deepEqual(resumo(caminho(clube, partidas))[0], ["fase2", "mm-02 2 2-2"]);
  assert.deepEqual(caminho(D, partidas), { situacao: "eliminado", fase: "grupos" });
});

test("com os grupos definidos, os adversários têm nome; quem perdeu sai da lista", () => {
  const partidas = encerrar([1, 2, 3, 4]);
  const [E, F] = grupoDe(2).clubes as [string, string];
  const [G, H] = grupoDe(3).clubes as [string, string];
  const [I, J] = grupoDe(4).clubes as [string, string];
  assert.deepEqual(resumo(caminho(A, partidas)).slice(0, 4), [
    ["fase2", `mm-01 2-2 ${F}`],
    ["fase3", `mm-33 1-2 ${E}+${B}`],
    ["oitavas", `mm-49 3-4 ${G}+${J}+${I}+${H}`],
    ["quartas", "mm-57 5-8"],
  ]);
  // A passou, o jogo ao lado também acabou, e a partida 3 levou G adiante.
  const depois = { "mm-01": [2, 0], "mm-02": [0, 1], "mm-03": [1, 0] } as Record<string, [number, number]>;
  assert.deepEqual(resumo(caminho(A, partidas, depois)).slice(0, 2), [
    ["fase3", `mm-33 1-2 ${B}`],
    ["oitavas", `mm-49 3-4 ${G}+${I}+${H}`],
  ]);
  assert.deepEqual(caminho(F, partidas, depois), { situacao: "eliminado", fase: "fase2" });
  // Empate sem os pênaltis: ninguém é dado como eliminado.
  assert.equal(resumo(caminho(F, partidas, { "mm-01": [1, 1] }))[0]![0], "fase2");
});

test("as frases de quem parou e dos grupos", () => {
  assert.deepEqual(
    (["grupos", "fase2", "oitavas", "quartas", "semi", "final"] as const).map(fraseDeEliminacao),
    [
      "Eliminado na fase de grupos.",
      "Eliminado na 2ª fase.",
      "Eliminado nas oitavas de final.",
      "Eliminado nas quartas de final.",
      "Eliminado na semifinal.",
      "Vice-campeão da Copinha 2027.",
    ],
  );
  assert.deepEqual([nomeDosGrupos([1, 2]), nomeDosGrupos([5, 8])], ["grupos 1 e 2", "grupos 5 a 8"]);
});
