/**
 * Ensaio com a fase de grupos de 2026: os placares do ESPN, lidos dia a dia, têm de chegar às
 * tabelas finais publicadas por outra fonte e aos 64 clubes que jogaram a 2ª fase.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { diaDe } from "@/agenda-core";
import { classificarGrupo } from "@/classificacao-core";
import { aplicarEspn, juntarLeitura, lerDia, MEMORIA_VAZIA } from "@/espn-core";
import type { Clube, Grupo, Partida } from "@/src/types";
import dados from "@/tests/dados/copinha-2026.json";

const GRUPOS: Grupo[] = dados.grupos.map(({ numero, tabela }) => ({
  numero,
  sede: "x",
  // Em ordem alfabética: a ordem da tabela final não pode vazar para o cálculo.
  clubes: tabela.map(([clube]) => String(clube)).sort(),
}));
const CLUBES: Clube[] = GRUPOS.flatMap(({ clubes }) =>
  clubes.map((nome) => ({ id: nome, nome, uf: "", nomeFpf: nome })),
);

const JOGOS = dados.grupos.flatMap(({ numero, jogos }) =>
  jogos.map(([inicio, a, golsA, golsB, b], indice) => {
    const id = `${numero}-${indice}`;
    const [mandante, visitante] = (indice % 2 ? [b, a] : [a, b]) as [string, string];
    const partida: Partida = {
      id,
      fase: "grupos",
      grupo: numero,
      inicio: new Date(String(inicio)).toISOString(),
      sede: null,
      // Metade invertida: o ESPN nem sempre usa a nossa ordem.
      mandante: { tipo: "clube", clube: mandante },
      visitante: { tipo: "clube", clube: visitante },
      situacao: "agendado",
      gols: null,
      canais: [],
    };
    const evento = {
      id,
      date: inicio,
      status: { type: { name: "STATUS_FULL_TIME", state: "post", completed: true } },
      competitions: [
        {
          competitors: [
            { score: String(golsA), team: { id: `t-${a}`, displayName: `${a} U20` } },
            { score: String(golsB), team: { id: `t-${b}`, displayName: `${b} U20` } },
          ],
        },
      ],
    };
    return { partida, evento };
  }),
);
const PARTIDAS = JOGOS.map(({ partida }) => partida);
const DIAS = [...new Set(PARTIDAS.map(({ inicio }) => diaDe(inicio!)))].sort();

test("os 192 jogos de 2026 levam às 32 tabelas finais e aos 64 classificados", () => {
  assert.equal(PARTIDAS.length, 192);
  assert.equal(CLUBES.length, 128);
  let memoria = MEMORIA_VAZIA;
  const certezas = new Map<string, string>();

  for (const dia of DIAS) {
    const events = JOGOS.filter(({ partida }) => diaDe(partida.inicio!) === dia).map(
      ({ evento }) => evento,
    );
    const agora = new Date(`${dia}T23:59:00-03:00`);
    const { placares, avisos } = lerDia({ events }, PARTIDAS, CLUBES, {}, agora);
    assert.deepEqual(avisos, []);
    memoria = juntarLeitura(memoria, placares, agora);

    // Quem foi dado como classificado ou eliminado cedo não pode mudar depois.
    for (const grupo of GRUPOS)
      for (const { clube, situacao } of classificarGrupo(grupo, aplicarEspn(PARTIDAS, memoria))) {
        const antes = certezas.get(clube);
        if (antes) assert.equal(situacao, antes, `${clube}, em ${dia}`);
        else if (situacao !== "em-disputa") certezas.set(clube, situacao);
      }
  }

  const finais = aplicarEspn(PARTIDAS, memoria);
  dados.grupos.forEach(({ numero, tabela, classificados }, indice) => {
    const linhas = classificarGrupo(GRUPOS[indice]!, finais);
    assert.deepEqual(
      linhas.map((l) => [
        l.clube, l.pontos, l.jogos, l.vitorias, l.empates, l.derrotas, l.golsPro, l.golsContra,
      ]),
      tabela,
      `grupo ${numero}`,
    );
    assert.deepEqual(linhas.map(({ posicao }) => posicao), [1, 2, 3, 4], `grupo ${numero}`);
    assert.deepEqual(
      linhas.filter(({ situacao }) => situacao === "classificado").map(({ clube }) => clube).sort(),
      [...classificados].sort(),
      `grupo ${numero}`,
    );
  });
});
