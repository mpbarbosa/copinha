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

/** `bg-<cor>/<opacidade>` sobre um fundo: as faixas de situação e as linhas da tabela. */
const tingir = (cor: string, fundo: string, opacidade: number): string =>
  `#${[1, 3, 5]
    .map((i) => {
      const [a, b] = [cor, fundo].map((hex) => parseInt(hex.slice(i, i + 2), 16));
      return Math.round(a * opacidade + b * (1 - opacidade)).toString(16).padStart(2, "0");
    })
    .join("")}`;

const FUNDOS_POR_TEXTO: Record<string, string[]> = {
  tinta: ["fundo", "superficie", "trilho", "selecionado", "festa"],
  "tinta-suave": ["fundo", "superficie", "trilho", "festa"],
  "tinta-selecionada": ["selecionado"],
  destaque: ["fundo", "superficie", "trilho", "festa"],
  "sobre-destaque": ["destaque"],
  agendado: ["superficie"],
  alerta: ["fundo", "superficie", "trilho", "festa"],
  // Botão escolhido, com as cores invertidas.
  superficie: ["tinta-selecionada"],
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

for (const tema of ["claro", "escuro"]) {
  test(`tema ${tema}: texto sobre fundo tingido tem contraste de ao menos 4,5`, () => {
    const cores = paleta(tema);
    for (const tinta of ["agendado", "destaque", "alerta", "perigo", "tinta-suave"]) {
      const fundo = tingir(cores.get(tinta)!, cores.get("superficie")!, 0.1);
      for (const texto of new Set([tinta, "tinta", "tinta-suave"])) {
        const valor = contraste(cores.get(texto)!, fundo);
        assert.ok(valor >= 4.5, `${texto} sobre ${tinta}/10: ${valor.toFixed(2)}`);
      }
    }
  });
}

test("os dois temas definem as mesmas cores", () => {
  assert.deepEqual([...paleta("claro").keys()], [...paleta("escuro").keys()]);
});
