import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { placarOuHora } from "@/agenda-core";
import { ErroDeLancamento, executar } from "@/lancamento-core";
import { aplicarManual, lerManual, MANUAL_VAZIO } from "@/manual-core";
import { criarLeitor, gravarArquivo, lerArquivo } from "@/manual-store";
import { ACERVO } from "@/src/data/acervo";
import type { Manual } from "@/src/types";
import { instanteDeBrasilia } from "@/tabela-core";

const DEPOIS = new Date("2027-01-12T12:00:00Z");
const JOGO = ACERVO.partidas.find(({ id }) => id === "g08-1")!;
const doJogo = (manual: Manual) =>
  aplicarManual(ACERVO.partidas, manual).find(({ id }) => id === JOGO.id)!;

/** Digita uma sequência de comandos, cada um sobre o resultado do anterior. */
const digitar = (comandos: string[], agora = DEPOIS): Manual =>
  comandos.reduce(
    (manual, comando) => executar(comando.split(" "), manual, ACERVO, agora).manual!,
    MANUAL_VAZIO,
  );
const recusa = (comando: string, motivo: RegExp, agora = DEPOIS, manual = MANUAL_VAZIO) =>
  assert.throws(
    () => executar(comando.split(" "), manual, ACERVO, agora),
    (erro) => erro instanceof ErroDeLancamento && motivo.test(erro.message),
    comando,
  );

test("o lançamento muda só o jogo dele e nunca cria nem remove jogos", () => {
  const partidas = aplicarManual(ACERVO.partidas, digitar(["encerrado g08-1 2x1"]));
  assert.equal(partidas.length, ACERVO.partidas.length);
  const mudadas = partidas.filter((partida, i) => partida !== ACERVO.partidas[i]);
  assert.deepEqual(mudadas, [{ ...JOGO, situacao: "encerrado", gols: [2, 1] }]);
});

test("do ao vivo ao encerrado, com cartões, e correção por cima", () => {
  const manual = digitar([
    "ao-vivo g08-1 1x0",
    "encerrado g08-1 2x1",
    "cartoes g08-1 0x1 2x3",
    "encerrado g08-1 2x2",
  ]);
  const jogo = doJogo(manual);
  assert.deepEqual([jogo.situacao, jogo.gols], ["encerrado", [2, 2]]);
  assert.deepEqual(jogo.cartoes, { vermelhos: [0, 1], amarelos: [2, 3] });
  assert.equal(placarOuHora(jogo), "2 × 2");
});

test("placar antes da hora é recusado, porque costuma ser código trocado", () => {
  const antes = new Date(Date.parse(JOGO.inicio!) - 1);
  recusa("encerrado g08-1 2x1", /só começa em/, antes);
  recusa("ao-vivo g08-1 0x0", /só começa em/, antes);
  assert.equal(doJogo(digitar(["ao-vivo g08-1 0x0"], new Date(JOGO.inicio!))).situacao, "ao-vivo");
  assert.equal(doJogo(digitar(["wo g08-1 3x0"], antes)).situacao, "wo");
});

test("adiar apaga o placar; remarcar devolve o jogo à agenda", () => {
  const adiado = digitar(["encerrado g08-1 2x1", "cartoes g08-1 0x0 1x1", "adiado g08-1"]);
  assert.deepEqual(adiado.partidas["g08-1"], { situacao: "adiado" });

  const { manual } = executar("horario g08-1 2027-01-11 21:30".split(" "), adiado, ACERVO, DEPOIS);
  assert.equal(doJogo(manual!).situacao, "agendado");
  assert.equal(doJogo(manual!).inicio, instanteDeBrasilia("2027-01-11", "21:30"));
});

test("W.O. aceita ficar sem placar, e troca de sede vale", () => {
  assert.equal(doJogo(digitar(["wo g08-1"])).gols, null);
  assert.equal(doJogo(digitar(["sede g08-1 franca"])).sede, "franca");
});

test("apagar volta à tabela da FPF", () => {
  assert.deepEqual(doJogo(digitar(["encerrado g08-1 2x1", "apagar g08-1"])), JOGO);
  recusa("apagar g08-1", /não tem lançamento/);
});

test("comandos errados não gravam nada", () => {
  recusa("", /Consultar/);
  recusa("placar g08-1 2x1", /Comando desconhecido/);
  recusa("encerrado g08-9 2x1", /Jogo inexistente/);
  recusa("encerrado g08-1", /use o formato 2x1/);
  recusa("encerrado g08-1 2-1", /use o formato 2x1/);
  recusa("encerrado g08-1 2x1 g08-2 0x0", /Sobrou texto/);
  recusa("wo g08-1 1x1", /não termina empatado/);
  recusa("cartoes g08-1 0x0 1x1", /sem placar/);
  recusa("sede g08-1 maracana", /sede desconhecida/);
  recusa("horario g08-1 2027-02-01 15:00", /fora do torneio/);
  recusa("horario g08-1 2027-01-05 25:00", /formato 15:00/);
  recusa("sorteio 33 a b", /grupo inexistente/);
  recusa("sorteio 8 corinthians", /ao menos dois/);
  recusa("sorteio 8 corinthians corinthians", /repetido/);
  recusa("sorteio 8 corinthians palmeiras", /fora do grupo/);
});

test("as consultas não alteram nada e mostram o código dos jogos", () => {
  const { texto, manual } = executar(["mostrar", "2027-01-02"], MANUAL_VAZIO, ACERVO, DEPOIS);
  assert.equal(manual, undefined);
  assert.equal(texto.split("\n").length, 4);
  assert.match(texto, /^g03-1 \| 02\/01 12:45 \| América \(\w\w\) x Athletic \(MG\)/);
  assert.match(executar(["sedes"], MANUAL_VAZIO, ACERVO, DEPOIS).texto, /^sorocaba \| /m);
});

test("a consulta do grupo pede o que falta, e o sorteio resolve", () => {
  // Todos 0 a 0: empate de quatro clubes em tudo, menos nos cartões ainda por informar.
  const jogos = [1, 2, 3, 4, 5, 6].map((n) => `g08-${n}`);
  const placares = digitar(jogos.map((id) => `encerrado ${id} 0x0`));
  const grupo = (manual: Manual) => executar(["grupo", "8"], manual, ACERVO, DEPOIS).texto;
  assert.match(grupo(placares), /falta informar: cartões/);

  const completo = digitar([
    ...jogos.map((id) => `encerrado ${id} 0x0`),
    ...jogos.map((id) => `cartoes ${id} 0x0 0x0`),
  ]);
  assert.match(grupo(completo), /falta informar: sorteio/);

  const { clubes } = ACERVO.grupos[7]!;
  const ordem = [...clubes].reverse();
  const { texto, manual } = executar(["sorteio", "8", ...ordem], completo, ACERVO, DEPOIS);
  assert.doesNotMatch(texto, /falta informar/);
  assert.match(texto, new RegExp(`1º ${ordem[0]} `));
  assert.match(
    executar(["apagar-sorteio", "8"], manual!, ACERVO, DEPOIS).texto,
    /falta informar: sorteio/,
  );
});

test("no arquivo, o lançamento inválido cai sozinho e é relatado", () => {
  const bom = { situacao: "encerrado", gols: [1, 0] };
  const ruins = {
    "g99-1": bom,
    "g08-2": { situacao: "encerrado" },
    "g08-3": { situacao: "encerrado", gols: [1, -1] },
    "g08-4": { situacao: "agendado", gols: [1, 0] },
    "g08-5": { ...bom, minuto: 30 },
    "g08-6": { ...bom, cartoes: { vermelhos: [0, 0] } },
    "g09-1": { inicio: "amanhã" },
    "g09-2": { situacao: "suspenso" },
    "g09-3": null,
    "g09-4": { canais: "cazetv" },
    "g09-5": { canais: ["cazetv", "cazetv"] },
  };
  const { manual, problemas } = lerManual(
    { partidas: { "g08-1": bom, ...ruins }, sorteios: { 8: ["x", "y"] } },
    ACERVO,
  );
  assert.deepEqual(manual.partidas, { "g08-1": bom });
  assert.deepEqual(manual.sorteios, {});
  assert.equal(problemas.length, Object.keys(ruins).length + 1);

  for (const formato of [null, [], "texto", {}, { partidas: [] }])
    assert.equal(lerManual(formato, ACERVO).problemas.length, 1);
});

const pasta = mkdtempSync(path.join(tmpdir(), "manual-"));
after(() => rmSync(pasta, { recursive: true }));

test("o site relê o arquivo quando ele muda e resiste a um arquivo quebrado", (t) => {
  t.mock.method(console, "error", () => {});
  const arquivo = path.join(pasta, "dados", "manual.json");
  const ler = criarLeitor(arquivo);
  assert.deepEqual(ler(), { manual: MANUAL_VAZIO, problemas: [] });

  const primeiro = digitar(["encerrado g08-1 2x1"]);
  gravarArquivo(arquivo, primeiro, ["encerrado", "g08-1", "2x1"]);
  assert.deepEqual(ler().manual, primeiro);
  assert.equal(ler(), ler());

  const segundo = digitar(["encerrado g08-1 3x1"]);
  gravarArquivo(arquivo, segundo, ["encerrado", "g08-1", "3x1"]);
  assert.deepEqual(ler().manual, segundo);

  writeFileSync(arquivo, "{ quebrado");
  assert.deepEqual(ler().manual, segundo);
  assert.equal(ler().problemas.length, 1);
  assert.throws(() => lerArquivo(arquivo));

  gravarArquivo(arquivo, primeiro, ["encerrado", "g08-1", "2x1"]);
  assert.deepEqual(ler(), { manual: primeiro, problemas: [] });
  const historico = readFileSync(path.join(pasta, "dados", "historico.log"), "utf8");
  assert.equal(historico.trim().split("\n").length, 3);
  assert.match(historico, /^2027-01-12T12:00:00.000Z encerrado g08-1 2x1$/m);
});

/** O acervo com os clubes já escritos na partida 01 da chave. */
const COM_CHAVE = {
  ...ACERVO,
  partidas: ACERVO.partidas.map((partida) =>
    partida.id === "mm-01" || partida.id === "mm-02"
      ? {
          ...partida,
          mandante: { tipo: "clube" as const, clube: partida.id === "mm-01" ? "franca-a" : "c" },
          visitante: { tipo: "clube" as const, clube: partida.id === "mm-01" ? "b" : "d" },
        }
      : partida,
  ),
};
const naChave = (comando: string, manual = MANUAL_VAZIO) =>
  executar(comando.split(" "), manual, COM_CHAVE, DEPOIS);

test("no mata-mata, os pênaltis lançados decidem quem avança", () => {
  const { manual, texto } = naChave("encerrado mm-01 1x1 4x5");
  assert.deepEqual(manual!.partidas["mm-01"], {
    situacao: "encerrado",
    gols: [1, 1],
    penaltis: [4, 5],
  });
  assert.match(texto, /1 x 1 .*pênaltis 4 x 5/);
  assert.match(naChave("mostrar mm-33", manual).texto, /b x Vencedor da partida 2/);
  assert.equal(naChave("mostrar fase2", manual).texto.split("\n").length, 32);

  // Corrigir o placar não pode carregar os pênaltis antigos.
  const corrigido = naChave("encerrado mm-01 2x1", manual).manual!;
  assert.equal(corrigido.partidas["mm-01"]!.penaltis, undefined);
  assert.match(naChave("mostrar mm-33", corrigido).texto, /franca-a x/);
  assert.match(naChave("apagar mm-01", manual).texto, /agendado/);
  // Durante a disputa, os pênaltis podem estar iguais.
  assert.deepEqual(naChave("ao-vivo mm-01 0x0 2x2").manual!.partidas["mm-01"]!.penaltis, [2, 2]);
});

test("recusa pênaltis impossíveis e placar de vaga em aberto", () => {
  for (const [comando, motivo] of [
    ["encerrado mm-01 1x1", /faltam os pênaltis/],
    ["encerrado mm-01 1x1 4x4", /não termina empatada/],
    ["encerrado mm-01 2x1 4x3", /só decidem empate/],
    ["encerrado mm-01 1x1 quatro", /Pênaltis: use o formato/],
    ["encerrado g08-1 1x1 4x3", /não tem pênaltis/],
    ["encerrado mm-33 1x0", /ainda não tem os dois clubes/],
    ["wo mm-33 3x0", /ainda não tem os dois clubes/],
  ] as const)
    assert.throws(
      () => naChave(comando),
      (erro) => erro instanceof ErroDeLancamento && motivo.test(erro.message),
      comando,
    );
  // Data e sede podem ser lançadas antes de se saber quem joga.
  assert.ok(naChave("horario mm-33 2027-01-14 15:00").manual);
});

test("o canal lançado substitui o da tabela e sobrevive a placar, adiamento e W.O.", () => {
  assert.deepEqual(JOGO.canais, ["paulistao"]);
  assert.deepEqual(doJogo(digitar(["canal g08-1 cazetv record"])).canais, ["cazetv", "record"]);
  assert.deepEqual(doJogo(digitar(["canal g08-1 a-definir"])).canais, []);
  for (const comando of ["encerrado g08-1 2x1", "adiado g08-1", "wo g08-1 3x0", "horario g08-1 2027-01-04 15:00"])
    assert.deepEqual(doJogo(digitar(["canal g08-1 cazetv", comando])).canais, ["cazetv"], comando);
  // O canal sozinho não mexe no placar que veio do ESPN.
  const comPlacar = ACERVO.partidas.map((partida) =>
    partida.id === JOGO.id ? { ...partida, situacao: "encerrado" as const, gols: [2, 1] as [number, number] } : partida,
  );
  const jogo = aplicarManual(comPlacar, digitar(["canal g08-1 cazetv"])).find(({ id }) => id === JOGO.id)!;
  assert.deepEqual([jogo.situacao, jogo.gols, jogo.canais], ["encerrado", [2, 1], ["cazetv"]]);
  assert.deepEqual(doJogo(digitar(["canal g08-1 cazetv", "apagar g08-1"])).canais, ["paulistao"]);
});

test("no mata-mata o canal vale antes dos clubes, e a resposta mostra a troca", () => {
  const { texto, manual } = naChave("canal mm-33 record-tv-aberta");
  assert.match(texto, /^antes: .*canal: a definir$/m);
  assert.match(texto, /^agora: .*canal: record-tv-aberta$/m);
  assert.deepEqual(manual!.partidas["mm-33"], { canais: ["record-tv-aberta"] });
  recusa("canal g08-1 globo", /canal desconhecido/);
  recusa("canal g08-1 cazetv a-definir", /canal desconhecido/);
  recusa("canal g08-1 cazetv cazetv", /canal repetido/);
  recusa("canal g08-1", /Informe o canal: paulistao, cazetv/);
  recusa("canal g99-1 cazetv", /Jogo inexistente/);
});
