import assert from "node:assert/strict";
import { test } from "node:test";

import {
  comTitulo,
  diasReservados,
  lugarNoTorneio,
  nomeDaVaga,
  tituloDoDocumento,
} from "@/pagina-core";
import { abaDaRota, formatarRota, lerRota, resolverRota } from "@/route-core";
import { ACERVO } from "@/src/data/acervo";

const VALIDOS = [
  "/",
  "/ao-vivo",
  "/jogos",
  "/jogos/2027-01-03",
  "/grupos",
  "/grupo/8",
  "/mata-mata",
  "/mata-mata/3",
  "/mata-mata/final",
  "/partida/mm-01",
  "/partida/mm-63",
  "/clubes",
  "/clube/corinthians",
  "/partida/g08-1",
  "/campeao",
  "/artilharia",
  "/sedes",
  "/sede/sorocaba",
];

const INVALIDOS = [
  "/nada",
  "/grupo",
  "/grupo/0",
  "/grupo/08",
  "/grupo/33",
  "/jogos/2027-01-01",
  "/jogos/2027-01-26",
  "/jogos/amanha",
  "/clube/nenhum",
  "/clube/%",
  "/partida/g08-7",
  "/partida/mm-64",
  "/mata-mata/0",
  "/mata-mata/9",
  "/sede/nenhuma",
  "/grupos/extra",
  "/jogos/2027-01-03/extra",
];

test("todo endereço válido volta a ser ele mesmo", () => {
  for (const caminho of VALIDOS) {
    const rota = resolverRota(caminho, ACERVO);
    assert.notEqual(rota.secao, "nao-encontrada", caminho);
    assert.equal(formatarRota(rota), caminho);
  }
});

test("endereço inexistente ou malformado não vira outra página", () => {
  for (const caminho of INVALIDOS) {
    assert.equal(resolverRota(caminho, ACERVO).secao, "nao-encontrada", caminho);
  }
});

test("grupo, clube e sede acendem a aba da lista a que pertencem", () => {
  assert.equal(abaDaRota(lerRota("/grupo/8")), "grupos");
  assert.equal(abaDaRota(lerRota("/clube/santos")), "clubes");
  assert.equal(abaDaRota(lerRota("/sede/sorocaba")), "sedes");
  assert.equal(abaDaRota(lerRota("/campeao")), "mata-mata");
  assert.equal(abaDaRota(lerRota("/partida/g08-1")), null);
});

test("cada endereço válido tem um título próprio", () => {
  const titulos = VALIDOS.map((caminho) => tituloDoDocumento(resolverRota(caminho, ACERVO), ACERVO));
  assert.equal(new Set(titulos).size, VALIDOS.length);
  assert.ok(titulos.includes("Real Soccer x Tirol · Copinha 2027"));
  assert.ok(titulos.includes("Jogos de 03/01 · Copinha 2027"));
});

test("vaga em aberto tem nome legível", () => {
  assert.equal(nomeDaVaga({ tipo: "grupo", grupo: 8, posicao: 1 }, ACERVO), "1º do grupo 8");
  const jogo = (id: string) => ACERVO.partidas.find((partida) => partida.id === id)!;
  assert.equal(lugarNoTorneio(jogo("g08-1")), "Grupo 8");
  assert.equal(lugarNoTorneio(jogo("mm-49")), "Oitavas de final, partida 49");
  assert.equal(lugarNoTorneio(jogo("mm-63")), "Final");
  assert.equal(diasReservados("fase2"), "12 ou 13/01");
  assert.equal(diasReservados("final"), "25/01");
  assert.equal(nomeDaVaga({ tipo: "vencedor", partida: "mm-01" }, ACERVO), "Vencedor da partida 1");
});

test("o título entra no HTML escapado", () => {
  assert.equal(comTitulo("<title>x</title>", `<b> & "$&"`), "<title>&lt;b&gt; &amp; &quot;$&amp;&quot;</title>");
});
