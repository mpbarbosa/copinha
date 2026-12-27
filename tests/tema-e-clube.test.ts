import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { iniciais } from "@/clube-core";
import { CLUBES } from "@/src/data/clubes";
import { CHAVE_DO_TEMA, temaInicial, temaOposto } from "@/tema-core";

test("a escolha salva vence a do aparelho; valor estranho é ignorado", () => {
  assert.equal(temaInicial("claro", true), "claro");
  assert.equal(temaInicial("escuro", false), "escuro");
  assert.equal(temaInicial(null, true), "escuro");
  assert.equal(temaInicial("roxo", false), "claro");
  assert.equal(temaOposto("claro"), "escuro");
});

test("o script de index.html decide igual a temaInicial", () => {
  const html = readFileSync("index.html", "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1];
  for (const salvo of [null, "claro", "escuro", "roxo"]) {
    for (const escuro of [true, false]) {
      const documento = { documentElement: { dataset: {} as Record<string, string> } };
      const armazem = { getItem: (chave: string) => (chave === CHAVE_DO_TEMA ? salvo : null) };
      const janela = { matchMedia: () => ({ matches: escuro }) };
      new Function("document", "localStorage", "window", script)(documento, armazem, janela);
      assert.equal(documento.documentElement.dataset.tema, temaInicial(salvo, escuro));
    }
  }
});

test("iniciais do escudo de reserva", () => {
  assert.equal(iniciais("Corinthians"), "COR");
  assert.equal(iniciais("XV de Jaú"), "XJ");
  assert.equal(iniciais("União/ABC"), "UA");
  assert.equal(iniciais("Vasco da Gama"), "VG");
  assert.equal(iniciais("Olímpia"), "OLÍ");
  for (const { nome } of CLUBES) assert.match(iniciais(nome), /^[\p{Lu}\d]{2,3}$/u, nome);
});
