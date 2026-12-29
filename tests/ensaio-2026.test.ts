/**
 * Ensaio com a Copinha de 2026: os placares do ESPN, lidos dia a dia, têm de chegar às tabelas
 * finais publicadas por outra fonte, aos 64 clubes que jogaram a 2ª fase e ao campeão.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { desfechoDoTorneio, retrospectoDoClube } from "@/campeao-core";
import { diaDe } from "@/agenda-core";
import { caminhoDoClube } from "@/caminho-core";
import { CHAVE, resolverChave, semVencedor as semVencedorDe, vencedorDe } from "@/chave-core";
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

interface JogoDeMataMata {
  dia: string;
  fase: string;
  evento: object;
}

/** A chave só casa nos dias de cada fase, os mesmos em 2026 e em 2027: basta trocar o ano. */
const em2027 = (instante: string) => instante.replace(/^2026/, "2027");

const MATA_MATA = dados.mataMata.map((linha, indice): JogoDeMataMata => {
  const [original, fase, a, golsA, golsB, b, penaltis] = linha as [
    string, string, string, number, number, string, [number, number]?,
  ];
  const inicio = em2027(original);
  const lado = (clube: string, gols: number, nosPenaltis?: number) => ({
    score: String(gols),
    ...(nosPenaltis !== undefined && { shootoutScore: nosPenaltis }),
    team: { id: `t-${clube}`, displayName: clube },
  });
  const name = penaltis ? "STATUS_FINAL_PEN" : "STATUS_FULL_TIME";
  return {
    dia: diaDe(new Date(inicio)),
    fase,
    evento: {
      id: `mata-${indice}`,
      date: inicio,
      status: { type: { name, state: "post", completed: true } },
      competitions: [
        { competitors: [lado(a, golsA, penaltis?.[0]), lado(b, golsB, penaltis?.[1])] },
      ],
    },
  };
});

test("os 63 jogos de mata-mata de 2026 seguem a nossa chave até o campeão", () => {
  assert.equal(MATA_MATA.length, 63);
  const dosGrupos = PARTIDAS.map((partida, indice): Partida => {
    const [, a, golsA, golsB] = dados.grupos.flatMap(({ jogos }) => jogos)[indice]!;
    const direto = partida.mandante.tipo === "clube" && partida.mandante.clube === a;
    const gols = (direto ? [golsA, golsB] : [golsB, golsA]) as [number, number];
    return { ...partida, inicio: em2027(partida.inicio!), situacao: "encerrado", gols };
  });
  let memoria = MEMORIA_VAZIA;
  const resolver = () =>
    resolverChave(aplicarEspn([...dosGrupos, ...CHAVE], memoria), GRUPOS, {}).partidas;
  const semVencedor: string[] = [];

  // A cada dia, o caminho de cada clube; no fim, conferido com o que aconteceu.
  const previstos: { clube: string; quando: string; caminho: ReturnType<typeof caminhoDoClube> }[] = [];
  const anotar = (quando: string, partidas: Partida[]) => {
    for (const grupo of GRUPOS)
      for (const clube of grupo.clubes)
        previstos.push({ clube, quando, caminho: caminhoDoClube(clube, grupo, partidas) });
  };
  for (const dia of DIAS.map(em2027)) {
    const ate = dosGrupos.map((partida): Partida =>
      diaDe(partida.inicio!) < dia ? partida : { ...partida, situacao: "agendado", gols: null },
    );
    anotar(`antes de ${dia}`, resolverChave([...ate, ...CHAVE], GRUPOS, {}).partidas);
  }
  anotar("fim dos grupos", resolver());

  for (const dia of [...new Set(MATA_MATA.map((jogo) => jogo.dia))]) {
    const doDia = MATA_MATA.filter((jogo) => jogo.dia === dia);
    const chave = resolver();
    const { placares, avisos } = lerDia(
      { events: doDia.map(({ evento }) => evento) },
      chave,
      CLUBES,
      {},
      new Date(`${dia}T23:59:00-03:00`),
    );
    // Todo jogo real casou com uma partida cujos dois clubes a chave já tinha definido.
    assert.deepEqual(avisos, [], dia);
    assert.deepEqual(
      Object.keys(placares).map((id) => chave.find((partida) => partida.id === id)?.fase).sort(),
      doDia.map(({ fase }) => fase).sort(),
      dia,
    );
    memoria = juntarLeitura(memoria, placares, new Date());

    for (const partida of resolver())
      if (semVencedorDe([partida]).length > 0) {
        semVencedor.push(partida.id);
        // O ESPN omitiu os pênaltis (4 a 3): sem lançamento à mão, a chave espera.
        const daCasa = partida.mandante.tipo === "clube" && partida.mandante.clube === "Atlético-PI";
        const penaltis: [number, number] = daCasa ? [4, 3] : [3, 4];
        memoria = {
          ...memoria,
          placares: {
            ...memoria.placares,
            [partida.id]: { ...memoria.placares[partida.id]!, penaltis },
          },
        };
      }
    anotar(dia, resolver());
  }

  assert.equal(semVencedor.length, 1);
  const final = resolver();
  assert.equal(final.filter(({ situacao }) => situacao === "encerrado").length, 192 + 63);
  assert.equal(vencedorDe(final.at(-1)!), "Cruzeiro");
  assert.deepEqual([...final.at(-1)!.gols!].sort(), [1, 2]);
  const desfecho = desfechoDoTorneio(final)!;
  assert.deepEqual([desfecho.campeao, desfecho.vice], ["Cruzeiro", "São Paulo"]);
  const { jogos: disputados, vitorias, empates, derrotas } = retrospectoDoClube(final, "Cruzeiro");
  assert.equal(disputados, 9);
  assert.equal(vitorias + empates + derrotas, 9);

  const clubeEm = (partida: Partida, lado: "mandante" | "visitante") => {
    const vaga = partida[lado];
    return vaga.tipo === "clube" ? vaga.clube : "";
  };
  const doClube = (clube: string) =>
    final.filter(
      (partida) =>
        partida.fase !== "grupos" &&
        [clubeEm(partida, "mandante"), clubeEm(partida, "visitante")].includes(clube),
    );
  const grupoDe = (clube: string) => GRUPOS.find(({ clubes }) => clubes.includes(clube))!.numero;
  let conferidos = 0;
  for (const { clube, quando, caminho } of previstos) {
    const jogos = doClube(clube);
    const onde = `${clube}, ${quando}`;
    if (caminho.situacao === "campeao") assert.equal(clube, "Cruzeiro", onde);
    else if (caminho.situacao === "eliminado")
      assert.equal(caminho.fase, jogos.at(-1)?.fase ?? "grupos", onde);
    else
      for (const { fase, opcoes } of caminho.passos) {
        const real = jogos.find((partida) => partida.fase === fase);
        if (!real) continue;
        const opcao = opcoes.find(({ partida }) => partida.id === real.id);
        assert.ok(opcao, `${onde}: não previu ${real.id}`);
        const lados = ["mandante", "visitante"] as const;
        const lado = lados.find((item) => clubeEm(real, item) !== clube)!;
        const adversario = clubeEm(real, lado);
        if (opcao.ladoDoAdversario) assert.equal(opcao.ladoDoAdversario, lado, onde);
        if (opcao.candidatos) assert.ok(opcao.candidatos.includes(adversario), onde);
        const [primeiro, ultimo] = opcao.grupos;
        const numero = grupoDe(adversario);
        assert.ok(primeiro <= numero && numero <= ultimo, `${onde}: ${adversario}`);
        conferidos++;
      }
  }
  assert.ok(conferidos > 1000, String(conferidos));
  // No último dia, cada clube está onde parou.
  const fins = previstos.slice(-128).map(({ caminho }) =>
    caminho.situacao === "eliminado" ? caminho.fase : caminho.situacao,
  );
  const quantos = Object.fromEntries([...new Set(fins)].map((fim) => [fim, fins.filter((x) => x === fim).length]));
  assert.deepEqual(quantos, {
    grupos: 64, fase2: 32, fase3: 16, oitavas: 8, quartas: 4, semi: 2, final: 1, campeao: 1,
  });
});
