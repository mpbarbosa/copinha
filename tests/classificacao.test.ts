import assert from "node:assert/strict";
import { test } from "node:test";

import { classificarGrupo, type Linha } from "@/classificacao-core";
import { ACERVO } from "@/src/data/acervo";
import type { Grupo, Partida } from "@/src/types";

const GRUPO: Grupo = { numero: 1, sede: "x", clubes: ["a", "b", "c", "d"] };

interface Extras {
  vermelhos?: [number, number];
  amarelos?: [number, number];
  semCartoes?: boolean;
  situacao?: Partida["situacao"];
}

/** `jogo("a 2-1 b")`. Sem placar, `jogo("a b")` ainda não aconteceu. */
const jogo = (texto: string, extras: Extras = {}): Partida => {
  const [, mandante, g1, g2, visitante] = /^(\w) (?:(\d+)-(\d+) )?(\w)$/.exec(texto)!;
  return {
    id: texto,
    fase: "grupos",
    grupo: 1,
    inicio: null,
    sede: null,
    mandante: { tipo: "clube", clube: mandante! },
    visitante: { tipo: "clube", clube: visitante! },
    situacao: extras.situacao ?? (g1 ? "encerrado" : "agendado"),
    gols: g1 ? [Number(g1), Number(g2)] : null,
    ...(!extras.semCartoes && {
      cartoes: { vermelhos: extras.vermelhos ?? [0, 0], amarelos: extras.amarelos ?? [0, 0] },
    }),
    canais: [],
  };
};

const classificar = (jogos: Partida[], sorteio?: string[]) =>
  classificarGrupo(GRUPO, jogos, sorteio);
const ordem = (linhas: Linha[]) => linhas.map(({ clube, posicao }) => `${posicao}${clube}`).join(" ");
const de = (linhas: Linha[], clube: string) => linhas.find((linha) => linha.clube === clube)!;

test("soma pontos, gols e cartões dos dois lados do placar", () => {
  const linhas = classificar([
    jogo("a 2-1 b", { vermelhos: [1, 0], amarelos: [2, 3] }),
    jogo("c 1-1 a", { amarelos: [0, 4] }),
    jogo("d 3-0 a"),
  ]);
  // Não pode mais ser o 1º: se `d` perder o que falta, `c` o vence e passa `a` no saldo.
  assert.deepEqual(de(linhas, "a"), {
    clube: "a",
    posicao: 1,
    pontos: 4,
    jogos: 3,
    vitorias: 1,
    empates: 1,
    derrotas: 1,
    golsPro: 3,
    golsContra: 5,
    saldo: -2,
    vermelhos: 1,
    amarelos: 6,
    pendencia: null,
    melhorPosicao: 2,
    piorPosicao: 4,
    situacao: "em-disputa",
  });
});

/** `a` vence todos, `d` perde todos; `b` e `c` empatam entre si e decidem pelo jogo com `d`. */
const comBeCEmpatados = (bd: Partida, cd: Partida, bc: Extras = {}): Partida[] => [
  jogo("a 1-0 b"), jogo("a 1-0 c"), jogo("a 1-0 d"), jogo("b 0-0 c", bc), bd, cd,
];

test("alínea a: vitórias vêm antes do saldo", () => {
  // Só aparece com 5 clubes: b empata as quatro; c soma os mesmos 4 pontos com uma vitória.
  const linhas = classificarGrupo({ ...GRUPO, clubes: ["a", "b", "c", "d", "e"] }, [
    jogo("b 0-0 a"), jogo("b 0-0 c"), jogo("b 0-0 d"), jogo("b 0-0 e"),
    jogo("c 1-0 a"), jogo("c 0-9 d"), jogo("c 0-9 e"),
    jogo("a 0-0 d"), jogo("a 0-0 e"), jogo("d 0-0 e"),
  ]);
  assert.deepEqual([de(linhas, "b").pontos, de(linhas, "c").pontos], [4, 4]);
  assert.ok(de(linhas, "c").posicao < de(linhas, "b").posicao);
});

test("alínea b: saldo vem antes dos gols marcados", () => {
  const linhas = classificar(comBeCEmpatados(jogo("b 3-2 d"), jogo("c 2-0 d")));
  assert.equal(ordem(linhas), "1a 2c 3b 4d");
});

test("alínea c: gols marcados vêm antes dos cartões", () => {
  const linhas = classificar(
    comBeCEmpatados(jogo("b 1-0 d"), jogo("c 3-2 d", { vermelhos: [2, 0], amarelos: [5, 0] })),
  );
  assert.equal(ordem(linhas), "1a 2c 3b 4d");
});

test("alínea d: menos vermelhos vêm antes de menos amarelos", () => {
  const linhas = classificar(
    comBeCEmpatados(jogo("b 1-0 d", { vermelhos: [1, 0] }), jogo("c 1-0 d", { amarelos: [6, 0] })),
  );
  assert.equal(ordem(linhas), "1a 2c 3b 4d");
});

/** `b` e `c` iguais em tudo até o saldo e os gols; `c` venceu `b`. */
const comVitoriaDeCSobreB = (cb: Extras = {}): Partida[] => [
  jogo("c 1-0 b", cb), jogo("c 1-0 d"), jogo("a 1-0 c"),
  jogo("b 1-0 a"), jogo("b 1-0 d"), jogo("a 0-0 d"),
];

test("alínea e: menos amarelos vêm antes do confronto direto", () => {
  const linhas = classificar(comVitoriaDeCSobreB({ amarelos: [1, 0] }));
  assert.equal(ordem(linhas), "1b 2c 3a 4d");
});

test("alínea f: confronto direto entre dois clubes", () => {
  assert.equal(ordem(classificar(comVitoriaDeCSobreB())), "1c 2b 3a 4d");
});

/** `a` vence `b`, que vence `c`, que vence `a`; todos vencem `d` por 1 a 0. */
const comEmpateTriplo = (ad: Extras = {}): Partida[] => [
  jogo("a 1-0 b"), jogo("b 1-0 c"), jogo("c 1-0 a"),
  jogo("a 1-0 d", ad), jogo("b 1-0 d"), jogo("c 1-0 d"),
];

test("empate triplo pula o confronto direto e vai a sorteio", () => {
  const linhas = classificar(comEmpateTriplo());
  assert.equal(ordem(linhas), "1a 1b 1c 4d");
  for (const clube of ["a", "b", "c"]) {
    const { pendencia, situacao, melhorPosicao, piorPosicao } = de(linhas, clube);
    assert.deepEqual([pendencia, situacao], ["sorteio", "em-disputa"]);
    assert.deepEqual([melhorPosicao, piorPosicao], [1, 3]);
  }
  assert.equal(de(linhas, "d").situacao, "eliminado");
  assert.equal(ordem(classificar(comEmpateTriplo(), ["c", "a", "b"])), "1c 2a 3b 4d");
});

test("empate triplo reduzido a dois pelos cartões volta ao confronto direto", () => {
  // Sem `a`, que levou um amarelo, sobram b e c, e b venceu c.
  const linhas = classificar(comEmpateTriplo({ amarelos: [1, 0] }), ["c", "b", "a"]);
  assert.equal(ordem(linhas), "1b 2c 3a 4d");
});

test("alínea g: sem o sorteio fica pendente; com ele, resolve", () => {
  const jogos = comBeCEmpatados(jogo("b 1-0 d"), jogo("c 1-0 d"));
  const pendentes = classificar(jogos);
  assert.equal(ordem(pendentes), "1a 2b 2c 4d");
  assert.equal(de(pendentes, "b").pendencia, "sorteio");
  assert.equal(de(classificar(jogos, ["c"]), "b").pendencia, "sorteio");

  const resolvidos = classificar(jogos, ["c", "b"]);
  assert.equal(ordem(resolvidos), "1a 2c 3b 4d");
  assert.deepEqual(resolvidos.map(({ situacao }) => situacao), [
    "classificado", "classificado", "eliminado", "eliminado",
  ]);
});

test("cartões não informados deixam o desempate pendente, mesmo com sorteio", () => {
  const jogos = comBeCEmpatados(jogo("b 1-0 d", { semCartoes: true }), jogo("c 1-0 d"));
  const linhas = classificar(jogos, ["c", "b"]);
  assert.equal(ordem(linhas), "1a 2b 2c 4d");
  assert.deepEqual([de(linhas, "b").vermelhos, de(linhas, "b").pendencia], [null, "cartoes"]);
  assert.equal(de(linhas, "c").pendencia, "cartoes");
  assert.equal(de(linhas, "a").situacao, "classificado");
});

test("cartões que faltam não atrapalham quando os gols decidem", () => {
  const jogos = comBeCEmpatados(jogo("b 1-0 d"), jogo("c 2-0 d")).map((partida) => ({
    ...partida,
    cartoes: undefined,
  }));
  const linhas = classificar(jogos);
  assert.equal(ordem(linhas), "1a 2c 3b 4d");
  assert.ok(linhas.every(({ pendencia }) => pendencia === null));
});

test("empate pendente dentro das vagas não impede a classificação", () => {
  const linhas = classificar([
    jogo("a 0-0 b"), jogo("a 1-0 c"), jogo("a 1-0 d"),
    jogo("b 1-0 c"), jogo("b 1-0 d"), jogo("c 0-0 d"),
  ]);
  assert.equal(ordem(linhas), "1a 1b 3c 3d");
  assert.deepEqual(
    linhas.map(({ situacao, pendencia }) => `${situacao} ${pendencia}`),
    ["classificado sorteio", "classificado sorteio", "eliminado sorteio", "eliminado sorteio"],
  );
});

test("W.O. conta e não exige cartões; ao vivo, adiado e outro grupo não contam", () => {
  const linhas = classificar([
    jogo("a 3-0 b", { situacao: "wo", semCartoes: true }),
    jogo("a 1-0 c", { situacao: "ao-vivo" }),
    jogo("b 1-0 d", { situacao: "adiado" }),
    { ...jogo("c 5-0 d"), grupo: 2 },
    // W.O. ainda sem placar informado: não inventamos o 3 a 0.
    { ...jogo("c d", { situacao: "wo" }) },
  ]);
  assert.deepEqual(
    ["a", "b", "c", "d"].map((clube) => [de(linhas, clube).pontos, de(linhas, clube).jogos]),
    [[3, 1], [0, 1], [0, 0], [0, 0]],
  );
  assert.equal(de(linhas, "a").vermelhos, 0);
});

test("grupo sem todos os jogos na lista não é dado por terminado", () => {
  const linhas = classificar([jogo("a 1-0 b")]);
  assert.ok(linhas.every(({ situacao }) => situacao === "em-disputa"));
});

test("antes da estreia, os 32 grupos estão empatados, sem pendência", () => {
  for (const grupo of ACERVO.grupos) {
    const linhas = classificarGrupo(grupo, ACERVO.partidas);
    assert.deepEqual(linhas.map(({ clube }) => clube), grupo.clubes);
    for (const { posicao, pendencia, melhorPosicao, piorPosicao, situacao } of linhas)
      assert.deepEqual(
        [posicao, pendencia, melhorPosicao, piorPosicao, situacao],
        [1, null, 1, 4, "em-disputa"],
      );
  }
});

test("vaga garantida antes da última rodada", () => {
  const linhas = classificar([
    jogo("a 1-0 c"), jogo("a 1-0 d"), jogo("b 1-0 c"), jogo("b 1-0 d"), jogo("a b"), jogo("c d"),
  ]);
  assert.deepEqual(linhas.map(({ clube, situacao }) => `${clube} ${situacao}`), [
    "a classificado", "b classificado", "c eliminado", "d eliminado",
  ]);
  assert.deepEqual([de(linhas, "a").melhorPosicao, de(linhas, "a").piorPosicao], [1, 2]);
});

test("um empate com muitos gols entre os rivais ainda pode eliminar quem já terminou", () => {
  const jogados = [
    jogo("a 1-1 b"), jogo("a 1-1 c"), jogo("a 1-0 d"), jogo("b 1-0 d"), jogo("c 1-0 d"),
  ];
  const antes = de(classificar([...jogados, jogo("b c")]), "a");
  assert.deepEqual([antes.posicao, antes.piorPosicao, antes.situacao], [1, 3, "em-disputa"]);
  assert.equal(de(classificar([...jogados, jogo("b 3-3 c")]), "a").situacao, "eliminado");
});

const PARES = ["a b", "c d", "a c", "b d", "a d", "b c"] as const;
const comPlacar = (par: string, g1: number, g2: number, extras?: Extras) =>
  jogo(par.replace(" ", ` ${g1}-${g2} `), extras);

test("num grupo de 4, empate em pontos implica empate em vitórias", () => {
  const PLACARES = [[1, 0], [0, 1], [0, 0]] as const;
  for (let codigo = 0; codigo < 729; codigo += 1) {
    const linhas = classificar(
      PARES.map((par, i) => {
        const [g1, g2] = PLACARES[Math.floor(codigo / 3 ** i) % 3]!;
        return comPlacar(par, g1, g2);
      }),
    );
    for (const x of linhas)
      for (const y of linhas) if (x.pontos === y.pontos) assert.equal(x.vitorias, y.vitorias);
  }
});

test("melhor e pior posição coincidem com a força bruta na última rodada", () => {
  // Gerador fixo, para a falha se repetir.
  let semente = 2027;
  const sortear = (limite: number) => {
    semente = (semente * 48271) % 2147483647;
    return semente % limite;
  };
  const GOLS = 8;
  for (let caso = 0; caso < 25; caso += 1) {
    const semCartoes = caso % 5 === 0;
    const cartoes = (): Extras => ({
      semCartoes,
      vermelhos: [sortear(2), sortear(2)],
      amarelos: [sortear(3), sortear(3)],
    });
    const jogados = PARES.slice(0, 4).map((par) => comPlacar(par, sortear(3), sortear(3), cartoes()));
    const previstas = classificar([...jogados, jogo("a d"), jogo("b c")]);
    const vistas = new Map<string, [number, number]>();
    for (let codigo = 0; codigo < GOLS ** 4; codigo += 1) {
      const [g1, g2, g3, g4] = [0, 1, 2, 3].map((i) => Math.floor(codigo / GOLS ** i) % GOLS);
      const finais = classificar([
        ...jogados,
        comPlacar("a d", g1!, g2!, { semCartoes: true }),
        comPlacar("b c", g3!, g4!, { semCartoes: true }),
      ]);
      for (const { clube, melhorPosicao, piorPosicao } of finais) {
        const [melhor, pior] = vistas.get(clube) ?? [melhorPosicao, piorPosicao];
        vistas.set(clube, [Math.min(melhor, melhorPosicao), Math.max(pior, piorPosicao)]);
      }
    }
    for (const { clube, melhorPosicao, piorPosicao } of previstas)
      assert.deepEqual([melhorPosicao, piorPosicao], vistas.get(clube), `caso ${caso}, clube ${clube}`);
  }
});
