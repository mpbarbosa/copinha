/** Leitura e escrita de `manual.json`. O site só lê; quem grava é `lancar.ts`. */

import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { ErroDeLancamento } from "@/lancamento-core";
import { lerManual, MANUAL_VAZIO, type Leitura } from "@/manual-core";
import { ACERVO_COMPLETO } from "@/src/data/acervo";
import type { Manual } from "@/src/types";

/** Fora de `dist/`, que muda a cada versão. */
export const ARQUIVO_MANUAL = process.env.COPINHA_MANUAL ?? path.join("data", "manual.json");

/** Lança erro se o arquivo existir e não for JSON: gravar por cima perderia tudo. */
export const lerArquivo = (arquivo: string): Leitura => {
  if (!existsSync(arquivo)) return { manual: MANUAL_VAZIO, problemas: [] };
  const texto = readFileSync(arquivo, "utf8");
  try {
    return lerManual(JSON.parse(texto), ACERVO_COMPLETO);
  } catch {
    throw new ErroDeLancamento(`${arquivo} está ilegível. Veja docs/operacao.md.`);
  }
};

/** Grava ao lado e troca de uma vez: o site nunca lê um arquivo pela metade. */
export const gravarArquivo = (arquivo: string, manual: Manual, comando: string[]): void => {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(`${arquivo}.novo`, `${JSON.stringify(manual, null, 2)}\n`, { mode: 0o644 });
  renameSync(`${arquivo}.novo`, arquivo);
  appendFileSync(
    path.join(path.dirname(arquivo), "historico.log"),
    `${manual.atualizadoEm} ${comando.join(" ")}\n`,
  );
};

/** Relê o arquivo só quando ele muda. Se a leitura falha, mantém o último estado bom. */
export const criarLeitor = (arquivo: string): (() => Leitura) => {
  let marca = "";
  let atual: Leitura = { manual: MANUAL_VAZIO, problemas: [] };

  return () => {
    try {
      const estado = statSync(arquivo, { throwIfNoEntry: false });
      const nova = estado ? `${estado.ino}-${estado.mtimeMs}-${estado.size}` : "sem arquivo";
      if (nova !== marca) {
        marca = nova;
        atual = lerArquivo(arquivo);
        for (const problema of atual.problemas) console.warn(`manual.json: ${problema}`);
      }
    } catch (erro) {
      console.error(
        "Mantido o último estado dos lançamentos:",
        erro instanceof Error ? erro.message : erro,
      );
      atual = { ...atual, problemas: ["arquivo ilegível; mantido o último estado"] };
    }
    return atual;
  };
};
