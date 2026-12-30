import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import {
  comPosicao,
  lerMemoriaDasSumulas,
  montarArtilharia,
  nomeCurto,
  numeroDaSumula,
  placaresDiferentes,
  SEM_SUMULAS,
  sumulasABuscar,
  type SumulaLida,
} from "@/artilharia-core";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";
import { clubesDaSumula, lerSumula } from "@/sumula-core";
import { criarLeitorDeSumulas } from "@/sumula-store";
import { montarPdf, sumulaFicticia, type SumulaFicticia } from "./sumula-ficticia";

const partida = (id: string, mais: Partial<Partida> = {}): Partida => ({
  ...ACERVO.partidas.find((item) => item.id === id)!,
  ...mais,
});
/** Real Soccer x Tirol, 3 de janeiro. */
const JOGO = partida("g08-1", { situacao: "encerrado", gols: [2, 2] });
const NUMERO = JOGO.numeroFpf!;

const EXEMPLO: SumulaFicticia = {
  numero: NUMERO,
  data: "03/01/2027",
  equipes: ["Real Soccer", "Tirol (CE)"],
  resultado: "2 X 2",
  relacao: [
    [[9, "Fulano de Souza Exemplo Comprido Júnior"], [10, "Beltrano (Teste) da Silva"]],
    [[9, "Sicrano Modelo de Ávila"], [4, "Outro Nome Inventado"]],
  ],
  gols: [
    { equipe: "Real Soccer", camisa: 9, jogador: "Fulano de Souza Exemplo Com... - (Fulano)" },
    { equipe: "Tirol (CE)", camisa: 4, jogador: "Outro Nome Inventado - (Muralha)", tipo: "CT" },
    { equipe: "Tirol (CE)", camisa: 9, jogador: "Sicrano Modelo de Ávila - (Sicrano)", tipo: "PN" },
    { equipe: "Tirol (CE)", camisa: 9, jogador: "Sicrano Modelo de Ávila - (Sicrano)", tipo: "FT" },
  ],
};

test("a súmula dá autores com o nome inteiro, o lado e o tipo de cada gol", () => {
  const lida = lerSumula(sumulaFicticia(EXEMPLO));
  assert.deepEqual(
    [lida.numero, lida.dia, lida.equipes, lida.gols],
    [NUMERO, "2027-01-03", ["Real Soccer", "Tirol (CE)"], [2, 2]],
  );
  assert.deepEqual(lida.autores, [
    { lado: 0, nome: "Fulano de Souza Exemplo Comprido Júnior", apelido: "Fulano", tipo: "normal" },
    { lado: 1, nome: "Outro Nome Inventado", apelido: "Muralha", tipo: "contra" },
    { lado: 1, nome: "Sicrano Modelo de Ávila", apelido: "Sicrano", tipo: "penalti" },
    { lado: 1, nome: "Sicrano Modelo de Ávila", apelido: "Sicrano", tipo: "falta" },
  ]);
  // A FPF às vezes corta o fim do trecho comprimido.
  assert.equal(lerSumula(sumulaFicticia(EXEMPLO, 4)).autores.length, 4);
  assert.deepEqual(lerSumula(sumulaFicticia({ ...EXEMPLO, resultado: "0 X 0", gols: [] })).autores, []);
});

test("súmula incompleta ou que não soma o placar é recusada", () => {
  const recusa = (mais: Partial<SumulaFicticia>, motivo: RegExp) =>
    assert.throws(() => lerSumula(sumulaFicticia({ ...EXEMPLO, ...mais })), motivo);
  recusa({ resultado: "3 X 2" }, /os autores somam 2 x 2, e o resultado é 3 x 2/);
  recusa({ gols: EXEMPLO.gols.slice(1) }, /os autores somam/);
  recusa({ resultado: "" }, /sem resultado/);
  recusa({ data: "" }, /sem data/);
  recusa({ gols: [{ equipe: "Terceiro", camisa: 9, jogador: "Alguém" }] }, /equipe desconhecida/);
  assert.throws(() => lerSumula(Buffer.from("<html>erro</html>")), /não é um PDF/);
  assert.throws(() => lerSumula(montarPdf([])), /sem número/);
});

test("a numeração da súmula continua no mata-mata", () => {
  assert.equal(numeroDaSumula(JOGO), NUMERO);
  assert.equal(numeroDaSumula(partida("mm-01")), 193);
  assert.equal(numeroDaSumula(partida("mm-63")), 255);
  const numeros = ACERVO.partidas.map((item) => numeroDaSumula(item)!);
  assert.deepEqual(numeros.sort((a, b) => a - b), Array.from({ length: 255 }, (_, i) => i + 1));
});

test("a súmula só vale para a partida certa, e lados trocados são reconhecidos", () => {
  const ler = (mais: object, jogo = JOGO) =>
    clubesDaSumula({ ...EXEMPLO, dia: "2027-01-03", ...mais }, jogo, ACERVO.clubes);
  const { mandante, visitante } = JOGO;
  const ids = [mandante, visitante].map((vaga) => (vaga.tipo === "clube" ? vaga.clube : ""));
  assert.deepEqual(ler({}), ids);
  assert.deepEqual(ler({ equipes: ["Tirol (CE)", "Real Soccer"] }), [...ids].reverse());
  assert.match(String(ler({ numero: 1 })), /é do jogo 1/);
  assert.match(String(ler({ dia: "2027-01-04" })), /é de 2027-01-04/);
  assert.match(String(ler({ equipes: ["Flamengo (RJ)", "Goiás (GO)"] })), /Flamengo \(RJ\) e Goiás/);
  assert.match(String(ler({ numero: 193 }, partida("mm-01"))), /indefinidos/);
});

test("o nome curto usa o apelido só quando ele diz algo", () => {
  assert.equal(nomeCurto("Fulano Exemplo de Souza", "FULANO"), "Fulano Exemplo");
  assert.equal(nomeCurto("Fulano de Souza Exemplo Júnior", "Fulano"), "Fulano de Souza");
  assert.equal(nomeCurto("Fulano de Souza", "Muralha"), "Muralha");
  assert.equal(nomeCurto("Fulano de Souza", null), "Fulano de Souza");
  assert.equal(nomeCurto("Fulano", "Fulano"), "Fulano");
});

const lida = (autores: [nome: string, clube: string, penalti?: boolean][], mais: Partial<SumulaLida> = {}): SumulaLida => ({
  lidaEm: "2027-01-03T20:00:00.000Z",
  gols: [autores.length, 0],
  autores: autores.map(([nome, clube, penalti = false]) => ({ nome, apelido: null, clube, penalti })),
  ...mais,
});

test("a artilharia soma jogos, separa homônimos de clubes diferentes e divide posições", () => {
  const lista = montarArtilharia({
    sumulas: {
      "g08-1": lida([["Ana Lima", "tirol"], ["Ana Lima", "tirol", true], ["Zeca Reis", "tirol"]]),
      "g08-3": lida([["ANA LIMA", "tirol"], ["Ana Lima", "santos"], ["Zeca Reis", "tirol"], ["Bia Sá", "avai"], ["Bia Sá", "avai"]]),
    },
  });
  assert.deepEqual(comPosicao(lista).map(({ nome, clube, gols, penaltis, posicao }) => [posicao, nome, clube, gols, penaltis]), [
    [1, "Ana Lima", "tirol", 3, 1],
    [2, "Bia Sá", "avai", 2, 0],
    [2, "Zeca Reis", "tirol", 2, 0],
    [4, "Ana Lima", "santos", 1, 0],
  ]);
});

test("a busca espera o jogo acabar, insiste sem exagero e relê o que pode ser corrigido", () => {
  const inicio = Date.parse(JOGO.inicio!);
  const em = (horas: number) => new Date(inicio + horas * 3_600_000);
  const buscar = (horas: number, tentativa?: number, sumula?: number, jogo = JOGO) =>
    sumulasABuscar(
      [jogo],
      { sumulas: sumula === undefined ? {} : { [jogo.id]: lida([], { lidaEm: em(sumula).toISOString() }) } },
      new Map(tentativa === undefined ? [] : [[jogo.id, em(tentativa).getTime()]]),
      em(horas),
    ).length === 1;
  assert.equal(buscar(1.9), false);
  assert.equal(buscar(2), true);
  assert.equal(buscar(2.1, 2), false);
  assert.equal(buscar(2.2, 2), true);
  assert.equal(buscar(10.5, 10), false);
  assert.equal(buscar(11, 10), true);
  assert.equal(buscar(5, 3, 3), false);
  assert.equal(buscar(9, 3, 3), true);
  assert.equal(buscar(49, 3, 3), false);
  assert.equal(buscar(5, undefined, undefined, { ...JOGO, situacao: "ao-vivo" }), false);
  const todos = ACERVO.partidas.map((item) => ({ ...item, situacao: "encerrado" as const }));
  assert.equal(sumulasABuscar(todos, SEM_SUMULAS, new Map(), new Date("2027-02-01")).length, 20);
});

test("a memória estragada é descartada, e placar diferente vira aviso", () => {
  assert.deepEqual(lerMemoriaDasSumulas("nada"), SEM_SUMULAS);
  const boa = lida([["Ana Lima", "tirol"]]);
  const { sumulas } = lerMemoriaDasSumulas({
    sumulas: { "g08-1": boa, "g08-2": { ...boa, gols: ["1", 0] }, "g08-3": { ...boa, autores: [{ nome: 1 }] } },
  });
  assert.deepEqual(sumulas, { "g08-1": boa });
  assert.deepEqual(placaresDiferentes([JOGO], { sumulas }), ["g08-1: a súmula diz 1 x 0, e o site, 2 x 2"]);
  assert.deepEqual(placaresDiferentes([{ ...JOGO, gols: [1, 0] }], { sumulas }), []);
});

test("dois xarás do mesmo clube ganham o último nome", () => {
  const xaras = lida([["Ana Lima Sá", "tirol"], ["Ana Lima Reis", "tirol"], ["Ana Lima Paz", "avai"]]);
  const nomes = montarArtilharia({ sumulas: { "g08-1": xaras } }).map(({ nome }) => nome);
  assert.deepEqual(nomes, ["Ana Lima", "Ana Lima Reis", "Ana Lima Sá"]);
});

const pasta = mkdtempSync(path.join(tmpdir(), "sumulas-"));
const servidores: Server[] = [];
after(() => {
  for (const servidor of servidores) servidor.close();
  rmSync(pasta, { recursive: true });
});

/** Uma FPF de mentira: responde os arquivos dados e 404 para o resto. */
const servir = async (responder: (arquivo: string) => Buffer | number) => {
  const pedidos: string[] = [];
  const servidor = createServer((pedido, resposta) => {
    pedidos.push(pedido.url!);
    const achado = responder(pedido.url!);
    if (typeof achado === "number") resposta.writeHead(achado).end();
    else resposta.end(achado);
  });
  servidores.push(servidor);
  await new Promise<void>((pronto) => servidor.listen(0, "127.0.0.1", pronto));
  return { pedidos, endereco: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/s` };
};
const DEPOIS = new Date(Date.parse(JOGO.inicio!) + 3 * 3_600_000);

test("o leitor guarda os gols, sobrevive a reinício e desligado não pede nada", async () => {
  const arquivo = path.join(pasta, "ok", "sumulas.json");
  const { pedidos, endereco } = await servir((url) =>
    url === `/s/${NUMERO}.pdf` ? sumulaFicticia(EXEMPLO) : 404,
  );
  const outro = partida("g08-2", { situacao: "encerrado", gols: [1, 0] });
  const leitor = criarLeitorDeSumulas({ arquivo, endereco }, () => [JOGO, outro], 0);
  await leitor.buscar(DEPOIS);
  assert.deepEqual(montarArtilharia(leitor.memoria()), [
    { nome: "Sicrano Modelo", clube: "tirol", gols: 2, penaltis: 1 },
    { nome: "Fulano de Souza", clube: "real-soccer", gols: 1, penaltis: 0 },
  ]);
  // Ainda não publicada não é erro nem aviso.
  assert.deepEqual([leitor.saude().lidas, leitor.saude().erro, leitor.saude().avisos], [1, null, []]);
  const antes = pedidos.length;
  await leitor.buscar(DEPOIS);
  assert.equal(pedidos.length, antes);

  assert.equal(statSync(arquivo).mode & 0o777, 0o600);
  assert.doesNotMatch(readFileSync(arquivo, "utf8"), /1\/27|2\/27|Muralha/);
  const reiniciado = criarLeitorDeSumulas({ arquivo, endereco }, () => [JOGO], 0);
  assert.equal(reiniciado.saude().lidas, 1);

  const desligado = criarLeitorDeSumulas({ arquivo, endereco: "" }, () => [JOGO], 0);
  desligado.iniciar();
  assert.deepEqual([desligado.saude().ligado, desligado.saude().lidas], [false, 0]);
});

test("queda da FPF para a volta; súmula estranha só vira aviso", async () => {
  const outro = partida("g08-2", { situacao: "encerrado", gols: [1, 0] });
  const fora = await servir(() => 500);
  const arquivo = path.join(pasta, "ruim.json");
  const parado = criarLeitorDeSumulas({ arquivo, endereco: fora.endereco }, () => [JOGO, outro], 0);
  await parado.buscar(DEPOIS);
  assert.equal(fora.pedidos.length, 1);
  assert.match(parado.saude().erro!, /respondeu 500/);

  const errada = await servir(() => sumulaFicticia({ ...EXEMPLO, resultado: "5 X 2" }));
  const leitor = criarLeitorDeSumulas({ arquivo, endereco: errada.endereco }, () => [JOGO], 0);
  await leitor.buscar(DEPOIS);
  assert.deepEqual([leitor.saude().lidas, leitor.saude().erro], [0, null]);
  assert.match(leitor.saude().avisos[0]!, /^g08-1: os autores somam 2 x 2/);
});
