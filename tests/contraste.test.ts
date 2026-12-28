import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync("src/index.css", "utf8");

const paleta = (tema: string): Map<string, string> => {
  const bloco = css.match(new RegExp(`\\[data-tema="${tema}"\\] \\{([^}]*)\\}`))![1];
  return new Map([...bloco.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
};

const luminancia = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = parseInt(hex.slice(i, i + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contraste = (a: string, b: string): number => {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
};

const FUNDOS_POR_TEXTO: Record<string, string[]> = {
  tinta: ["fundo", "superficie", "trilho", "selecionado"],
  "tinta-suave": ["fundo", "superficie", "trilho"],
  "tinta-selecionada": ["selecionado"],
  destaque: ["fundo", "superficie", "trilho"],
  "sobre-destaque": ["destaque"],
  alerta: ["fundo", "superficie", "trilho"],
  perigo: ["fundo", "superficie"],
};

for (const tema of ["claro", "escuro"]) {
  test(`tema ${tema}: todo texto tem contraste de ao menos 4,5`, () => {
    const cores = paleta(tema);
    for (const [texto, fundos] of Object.entries(FUNDOS_POR_TEXTO)) {
      for (const fundo of fundos) {
        const valor = contraste(cores.get(texto)!, cores.get(fundo)!);
        assert.ok(valor >= 4.5, `${texto} sobre ${fundo}: ${valor.toFixed(2)}`);
      }
    }
  });
}

test("os dois temas definem as mesmas cores", () => {
  assert.deepEqual([...paleta("claro").keys()], [...paleta("escuro").keys()]);
});
