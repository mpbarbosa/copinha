import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { diaDe } from "@/agenda-core";
import {
  aplicarEspn,
  diasAConsultar,
  diasEmCampo,
  divergencias,
  espera,
  juntarLeitura,
  lerDia,
  lerMemoria,
  MEMORIA_VAZIA,
} from "@/espn-core";
import { criarConsultor } from "@/espn-store";
import { executar } from "@/lancamento-core";
import { aplicarManual, MANUAL_VAZIO } from "@/manual-core";
import { ACERVO } from "@/src/data/acervo";
import { APELIDOS_ESPN } from "@/src/data/apelidos-espn";
import type { Manual, Partida, PlacarEspn } from "@/src/types";

const { clubes, partidas } = ACERVO;
const jogo = (id: string) => partidas.find((partida) => partida.id === id)!;
// g08-2: Corinthians x Cerrado, 3/1 às 11h.
const JOGO = jogo("g08-2");
const DURANTE = new Date(Date.parse(JOGO.inicio!) + 3_600_000);

const TIPOS = {
  pre: { name: "STATUS_SCHEDULED", state: "pre", completed: false },
  in: { name: "STATUS_FIRST_HALF", state: "in", completed: false },
  fim: { name: "STATUS_FULL_TIME", state: "post", completed: true },
  penaltis: { name: "STATUS_FINAL_PEN", state: "post", completed: true },
  adiado: { name: "STATUS_POSTPONED", state: "post", completed: false },
  cancelado: { name: "STATUS_CANCELED", state: "post", completed: false },
};
type Lado = [id: string, nome: string, gols: unknown, penaltis?: number];
const COR: Lado = ["18464", "Corinthians U20", "2"];
const CER: Lado = ["999", "Cerrado U20", "1"];

const evento = (tipo: keyof typeof TIPOS, lados: Lado[] = [COR, CER], mais: object = {}) => ({
  id: "77",
  date: JOGO.inicio!.replace(":00.000Z", "Z"),
  status: { type: TIPOS[tipo] },
  competitions: [
    {
      competitors: lados.map(([id, displayName, score, shootoutScore]) => ({
        score,
        ...(shootoutScore !== undefined && { shootoutScore }),
        team: { id, displayName },
      })),
    },
  ],
  ...mais,
});
const ler = (eventos: unknown[], agora = DURANTE, tabela: Partida[] = partidas) =>
  lerDia({ events: eventos }, tabela, clubes, APELIDOS_ESPN, agora);

test("os apelidos apontam para clubes que existem, sem repetir", () => {
  const alvos = Object.values(APELIDOS_ESPN);
  assert.equal(new Set(alvos).size, alvos.length);
  for (const id of alvos) assert.ok(clubes.some((clube) => clube.id === id), id);
  assert.equal(APELIDOS_ESPN["21318"], undefined, "Forte não é o Fortaleza");
});

test("lê o placar na nossa ordem, venha o mandante de que lado vier", () => {
  for (const lados of [[COR, CER], [CER, COR]]) {
    const { placares, avisos } = ler([evento("in", lados)]);
    assert.deepEqual(placares, { "g08-2": { evento: "77", situacao: "ao-vivo", gols: [2, 1] } });
    assert.deepEqual(avisos, []);
  }
});

test("traduz cada situação e não adivinha as que dependem da FPF", () => {
  const situacao = (tipo: keyof typeof TIPOS) => ler([evento(tipo)]).placares["g08-2"];
  assert.deepEqual(situacao("fim"), { evento: "77", situacao: "encerrado", gols: [2, 1] });
  assert.equal(situacao("pre")?.gols, null);
  assert.deepEqual(situacao("adiado"), { evento: "77", situacao: "adiado", gols: null });
  assert.equal(situacao("cancelado"), undefined);
  assert.match(ler([evento("cancelado")]).avisos[0]!, /g08-2: situação sem tradução/);

  const nosPenaltis = evento("penaltis", [["18464", "Corinthians U20", "0", 1], ["999", "Cerrado", "0", 3]]);
  assert.deepEqual(ler([nosPenaltis]).placares["g08-2"]?.penaltis, [1, 3]);
});

test("acha o clube sem apelido pelo nome, com estado e acento ou não", () => {
  for (const nome of ["Cerrado", "CERRADO GO S20", "Cerrado Sub-20", "Cerrado EC GO"])
    assert.ok(ler([evento("in", [COR, ["1", nome, "0"]])]).placares["g08-2"], nome);
});

test("nome de vários clubes só vale quando o par decide", () => {
  const doPar = (nome: string, outro: string) =>
    partidas.find(({ mandante, visitante }) =>
      [nome, outro].every((id) =>
        [mandante, visitante].some((vaga) => vaga.tipo === "clube" && vaga.clube === id),
      ),
    )!;
  // Há um América em cada um destes grupos; o adversário diz qual é.
  for (const [america, outro, nomeDoOutro] of [
    ["america-sp", "athletic", "Athletic"],
    ["america-rn", "monte-roraima", "Monte Roraima"],
  ] as const) {
    const partida = doPar(america, outro);
    const lido = evento("in", [["1", "América", "0"], ["2", nomeDoOutro, "0"]], {
      date: partida.inicio,
    });
    const agora = new Date(Date.parse(partida.inicio!) + 60_000);
    assert.deepEqual(Object.keys(ler([lido], agora).placares), [partida.id]);
  }
});

test("jogo que não casa vira aviso com o número do time, e não placar", () => {
  const casos: [unknown, RegExp][] = [
    [evento("in", [COR, ["999", "Serrado U20", "0"]]), /Serrado U20 \(999\): clube desconhecido: Serrado/],
    [evento("in", [COR, ["18514", "Palmeiras U20", "0"]]), /não está na tabela/],
    [evento("in", [COR, CER], { date: "2027-01-05T14:00Z" }), /data distante da tabela \(g08-2\)/],
    [evento("in", [COR, ["999", "Cerrado", undefined]]), /placar inválido/],
    [evento("in", [COR, ["999", "Cerrado", "-1"]]), /placar inválido/],
    [evento("in", [COR]), /ilegível: 77/],
    [evento("in", [COR, CER], { date: "ontem" }), /ilegível/],
    [null, /ilegível: sem número/],
  ];
  for (const [bruto, motivo] of casos) {
    // O jogo bom ao lado continua valendo.
    const bom = evento("fim", [["131593", "Real Soccer U20", "0"], ["5", "Tirol", "0"]], {
      date: jogo("g08-1").inicio,
    });
    const { placares, avisos } = ler([bruto, bom]);
    assert.deepEqual(Object.keys(placares), ["g08-1"]);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0]!, motivo);
  }
  for (const resposta of [null, {}, { events: {} }, "erro"])
    assert.throws(() => lerDia(resposta, partidas, clubes, APELIDOS_ESPN, DURANTE));
});

test("recusa placar antes da hora e avisa horário diferente", () => {
  const cedo = new Date(Date.parse(JOGO.inicio!) - 31 * 60_000);
  assert.match(ler([evento("in")], cedo).avisos[0]!, /antes da hora/);
  assert.deepEqual(ler([evento("in")], cedo).placares, {});
  const mudou = evento("pre", [COR, CER], { date: "2027-01-03T18:00Z" });
  assert.match(ler([mudou], cedo).avisos[0]!, /g08-2 na tabela é 2027-01-03 11:00/);
});

test("entre dois registros do mesmo jogo, vale o mais adiantado", () => {
  const novo = evento("fim", [COR, CER], { id: "78" });
  for (const eventos of [[evento("adiado"), novo], [novo, evento("adiado")]])
    assert.equal(ler(eventos).placares["g08-2"]?.evento, "78");
});

const placar = (situacao: PlacarEspn["situacao"], gols: [number, number] | null, evento = "77") => ({
  "g08-2": { evento, situacao, gols },
});

test("a memória só muda quando o placar muda, e aceita correção", () => {
  const juntar = (de: ReturnType<typeof placar>, para: ReturnType<typeof placar>) =>
    juntarLeitura({ ...MEMORIA_VAZIA, placares: de }, para, DURANTE).placares["g08-2"];
  const vivo = { ...MEMORIA_VAZIA, placares: placar("ao-vivo", [1, 0]) };
  // O mesmo placar não é mudança, mas confirma que ele ainda vale.
  const confirmado = juntarLeitura(vivo, placar("ao-vivo", [1, 0]), DURANTE);
  assert.deepEqual(confirmado, { ...vivo, vistos: { "g08-2": DURANTE.toISOString() } });
  assert.equal(juntarLeitura(confirmado, {}, new Date()), confirmado);
  assert.deepEqual(juntarLeitura(confirmado, placar("encerrado", [1, 0]), DURANTE).vistos, {});
  const fim = { ...MEMORIA_VAZIA, placares: placar("encerrado", [1, 0]) };
  assert.equal(juntarLeitura(fim, placar("encerrado", [1, 0]), DURANTE), fim);
  assert.equal(juntarLeitura(vivo, {}, DURANTE), vivo);
  assert.equal(juntarLeitura(MEMORIA_VAZIA, placar("agendado", null), DURANTE), MEMORIA_VAZIA);
  assert.equal(juntarLeitura(vivo, placar("encerrado", [1, 0]), DURANTE).mudouEm, DURANTE.toISOString());

  // Gol anulado e placar corrigido depois do fim.
  assert.deepEqual(juntar(placar("ao-vivo", [1, 0]), placar("ao-vivo", [0, 0]))?.gols, [0, 0]);
  assert.deepEqual(juntar(placar("encerrado", [1, 0]), placar("encerrado", [2, 0]))?.gols, [2, 0]);
  // Encerrado não volta a "por começar"; ao vivo por engano, sim.
  assert.equal(juntar(placar("encerrado", [1, 0]), placar("agendado", null))?.situacao, "encerrado");
  assert.equal(juntar(placar("ao-vivo", [0, 0]), placar("agendado", null))?.situacao, "agendado");
  // O registro antigo, adiado, não apaga o resultado do novo.
  assert.equal(juntar(placar("encerrado", [1, 0], "78"), placar("adiado", null))?.evento, "78");
});

test("a memória gravada é conferida, item a item", () => {
  const bons = placar("encerrado", [1, 0]);
  const ruins = {
    a: { evento: "1", situacao: "encerrado", gols: null },
    b: { evento: "1", situacao: "ao-vivo", gols: [1, "0"] },
    c: { evento: 1, situacao: "ao-vivo", gols: [1, 0] },
    d: { evento: "1", situacao: "wo", gols: null },
    e: { evento: "1", situacao: "adiado", gols: [1, 0] },
    f: null,
  };
  assert.deepEqual(lerMemoria({ mudouEm: "x", placares: { ...bons, ...ruins } }), { ...MEMORIA_VAZIA, placares: bons });
  const vistos = { "g08-2": DURANTE.toISOString(), "g08-3": "ontem" };
  assert.deepEqual(lerMemoria({ placares: bons, vistos }).vistos, { "g08-2": DURANTE.toISOString() });
  for (const bruto of [null, [], {}, { placares: 1 }]) assert.deepEqual(lerMemoria(bruto), MEMORIA_VAZIA);
});

test("o lançamento manual prevalece inteiro; cartões completam o placar do ESPN", () => {
  const comEspn = aplicarEspn(partidas, { placares: placar("encerrado", [2, 1]) });
  assert.equal(comEspn.length, partidas.length);
  const com = (lancamento: Manual["partidas"][string], base = comEspn) =>
    aplicarManual(base, { ...MANUAL_VAZIO, partidas: { "g08-2": lancamento } }).find(
      ({ id }) => id === "g08-2",
    )!;
  assert.equal("evento" in com({}), false);
  assert.deepEqual(com({ situacao: "adiado" }).gols, null);
  assert.deepEqual(com({ situacao: "encerrado", gols: [3, 1] }).gols, [3, 1]);
  assert.deepEqual(com({ sede: "franca" }).gols, [2, 1]);

  const acervo = { ...ACERVO, partidas: comEspn };
  const { manual } = executar("cartoes g08-2 0x1 2x3".split(" "), MANUAL_VAZIO, acervo, DURANTE);
  assert.deepEqual(manual?.partidas["g08-2"], { cartoes: { vermelhos: [0, 1], amarelos: [2, 3] } });
  assert.deepEqual(com(manual!.partidas["g08-2"]!).gols, [2, 1]);

  const adiado = aplicarEspn(partidas, { placares: placar("adiado", null) });
  assert.equal(com({ inicio: "2027-01-05T18:00:00.000Z" }, adiado).situacao, "agendado");
});

test("aponta o lançamento esquecido que esconde o resultado do ESPN", () => {
  const espn = { placares: placar("encerrado", [2, 1]) };
  const com = (lancamento: Manual["partidas"][string]) => divergencias(espn, { partidas: { "g08-2": lancamento } });
  assert.deepEqual(com({ situacao: "ao-vivo", gols: [2, 1] }), ["g08-2"]);
  assert.deepEqual(com({ situacao: "encerrado", gols: [1, 1] }), ["g08-2"]);
  assert.deepEqual(com({ situacao: "encerrado", gols: [2, 1] }), []);
  assert.deepEqual(com({ sede: "franca" }), []);
});

test("consulta os dias certos, no ritmo certo", () => {
  const encerrados = (ate: string) =>
    partidas.map((partida) =>
      diaDe(partida.inicio!) <= ate ? { ...partida, situacao: "encerrado" as const } : partida,
    );
  // Antes do torneio: só os dois primeiros dias, para achar clubes sem apelido.
  const antes = new Date("2026-12-28T12:00:00Z");
  assert.deepEqual(diasAConsultar(partidas, antes), ["2027-01-02", "2027-01-03"]);
  assert.deepEqual(diasEmCampo(partidas, antes), []);
  assert.equal(espera(partidas, 0, antes), 600_000);

  assert.deepEqual(diasAConsultar(encerrados("2027-01-04"), new Date("2027-01-05T12:00:00Z")), [
    "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07",
  ]);
  // Fora do ar desde o dia 2: volta e busca tudo que ficou sem resultado.
  assert.deepEqual(diasAConsultar(partidas, new Date("2027-01-05T12:00:00Z")).slice(0, 4), [
    "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05",
  ]);

  const abertura = Date.parse(jogo("g03-1").inicio!);
  assert.equal(espera(partidas, 0, new Date(abertura - 90_000)), 90_000);
  assert.equal(espera(partidas, 0, new Date(abertura)), 30_000);
  assert.deepEqual(diasEmCampo(partidas, new Date(abertura)), ["2027-01-02"]);
  // Um jogo das 21h15 em Brasília já é dia 3 em UTC, mas o dia consultado é o 2.
  assert.deepEqual(diasEmCampo(partidas, new Date("2027-01-03T01:00:00Z")), ["2027-01-02"]);
  assert.deepEqual([1, 2, 3, 9].map((n) => espera(partidas, n, antes)), [30_000, 60_000, 120_000, 300_000]);
});

const pasta = mkdtempSync(path.join(tmpdir(), "espn-"));
let resposta = (_dia: string): { status: number; corpo: string } => ({ status: 200, corpo: '{"events":[]}' });
const falso = createServer((req, res) => {
  const { status, corpo } = resposta(new URL(req.url!, "http://x").searchParams.get("dates")!);
  res.writeHead(status).end(corpo);
});
await new Promise<void>((pronto) => falso.listen(0, "127.0.0.1", pronto));
after(() => {
  falso.close();
  rmSync(pasta, { recursive: true });
});

test("com o ESPN fora do ar, o último placar continua, até depois de reiniciar", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(console, "warn", () => {});
  const arquivo = path.join(pasta, "cache", "espn.json");
  const endereco = `http://127.0.0.1:${(falso.address() as AddressInfo).port}/`;
  const criar = () => {
    const consultor = criarConsultor({ arquivo, endereco }, () =>
      aplicarEspn(partidas, consultor.memoria()),
    );
    return consultor;
  };
  const doDia = (eventos: unknown[]) => (dia: string) => ({
    status: 200,
    corpo: JSON.stringify({ events: dia === "20270103" ? eventos : [] }),
  });
  const depois = (minutos: number) => new Date(DURANTE.getTime() + minutos * 60_000);

  const primeiro = criar();
  resposta = doDia([evento("in")]);
  await primeiro.consultar(DURANTE);
  assert.deepEqual(primeiro.memoria().placares["g08-2"]?.gols, [2, 1]);
  assert.equal(primeiro.saude().ultimoSucesso, DURANTE.toISOString());

  for (const ruim of [
    { status: 500, corpo: "" },
    { status: 200, corpo: "<html>" },
    { status: 200, corpo: "{}" },
  ]) {
    resposta = () => ruim;
    await primeiro.consultar(depois(1));
  }
  assert.equal(primeiro.saude().falhasSeguidas, 3);
  assert.ok(primeiro.saude().erro);
  assert.deepEqual(primeiro.memoria().placares["g08-2"]?.gols, [2, 1]);

  // Um dia com defeito não impede os outros nem conta como queda.
  resposta = (dia) => (dia === "20270102" ? { status: 500, corpo: "" } : doDia([evento("fim")])(dia));
  await primeiro.consultar(depois(11));
  assert.equal(primeiro.memoria().placares["g08-2"]?.situacao, "encerrado");
  assert.equal(primeiro.saude().falhasSeguidas, 0);
  assert.match(primeiro.saude().erro!, /2027-01-02/);

  assert.deepEqual(criar().memoria(), primeiro.memoria());
  assert.equal(JSON.parse(readFileSync(arquivo, "utf8")).placares["g08-2"].situacao, "encerrado");

  // Memória estragada não derruba o site: a próxima consulta a refaz.
  writeFileSync(arquivo, "{ quebrado");
  const refeito = criar();
  assert.deepEqual(refeito.memoria(), MEMORIA_VAZIA);
  await refeito.consultar(depois(12));
  assert.deepEqual(refeito.memoria().placares, primeiro.memoria().placares);
});

/** mm-33, sem data, com dois clubes que já se enfrentaram no grupo 8. */
const REENCONTRO: Partida = {
  ...ACERVO.partidas.find(({ id }) => id === "mm-33")!,
  mandante: JOGO.mandante,
  visitante: JOGO.visitante,
};
const comReencontro = (mudancas: Partial<Partida> = {}) => [
  ...partidas
    .filter(({ fase }) => fase === "grupos")
    .map((partida): Partida => ({ ...partida, situacao: "encerrado", gols: [0, 0] })),
  { ...REENCONTRO, ...mudancas },
];
const no = (dia: string) => new Date(`${dia}T18:30:00-03:00`);

test("partida do mata-mata sem data casa só nos dias da fase dela", () => {
  const em = (date: string) => ler([evento("fim", [COR, CER], { date })], no("2027-01-14"), comReencontro());
  assert.deepEqual(Object.keys(em("2027-01-14T18:00Z").placares), ["mm-33"]);
  // O jogo do grupo, relido, continua sendo o do grupo.
  assert.deepEqual(Object.keys(em(JOGO.inicio!).placares), ["g08-2"]);
  assert.match(em("2027-01-17T18:00Z").avisos[0]!, /data distante da tabela/);
});

test("sem data marcada, o ESPN é consultado nos dias da fase", () => {
  const tabela = comReencontro();
  assert.deepEqual(diasAConsultar(tabela, no("2027-01-14")), ["2027-01-14", "2027-01-15"]);
  assert.deepEqual(diasEmCampo(tabela, no("2027-01-14")), []);
  const vivo = comReencontro({ situacao: "ao-vivo", gols: [0, 0] });
  assert.deepEqual(diasEmCampo(vivo, no("2027-01-14")), ["2027-01-14", "2027-01-15"]);
  assert.equal(espera(vivo, 0, no("2027-01-14")), 30_000);
  // Esquecida como "ao vivo", não prende a consulta rápida para sempre.
  assert.deepEqual(diasEmCampo(vivo, no("2027-01-20")), []);
});

test("pênaltis diferentes são divergência; pênaltis omitidos pelo ESPN, não", () => {
  const comparar = (penaltis?: [number, number]) =>
    divergencias(
      { placares: { "mm-01": { evento: "1", situacao: "encerrado", gols: [1, 1], ...(penaltis && { penaltis }) } } },
      { partidas: { "mm-01": { situacao: "encerrado", gols: [1, 1], penaltis: [4, 3] } } },
    );
  assert.deepEqual(comparar(), []);
  assert.deepEqual(comparar([4, 3]), []);
  assert.deepEqual(comparar([3, 4]), ["mm-01"]);
});
