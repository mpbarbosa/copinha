/** Consulta o ESPN em ciclo, uma vez para todos os visitantes, e guarda o último estado em disco. */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  diasAConsultar,
  diasEmCampo,
  espera,
  juntarLeitura,
  lerDia,
  lerMemoria,
  MEMORIA_VAZIA,
  type MemoriaEspn,
} from "@/espn-core";
import { ACERVO } from "@/src/data/acervo";
import { APELIDOS_ESPN } from "@/src/data/apelidos-espn";
import type { Partida } from "@/src/types";

/** Fora de `dist/`, que muda a cada versão. */
export const ARQUIVO_ESPN = process.env.COPINHA_ESPN_MEMORIA ?? path.join("data", "espn.json");
/** Vazio desliga o ESPN: ficam a tabela, a memória e os lançamentos manuais. */
export const ENDERECO_ESPN =
  process.env.COPINHA_ESPN_URL ??
  "https://site.api.espn.com/apis/site/v2/sports/soccer/bra.saopaulo_youth_cup/scoreboard";

const LIMITE_DA_CONSULTA = 10_000;
const INTERVALO_DA_COMPLETA = 10 * 60_000;

/** Arquivo ausente ou ilegível é só memória perdida: a próxima consulta a refaz. */
export const lerMemoriaDoDisco = (arquivo: string): MemoriaEspn => {
  try {
    return lerMemoria(JSON.parse(readFileSync(arquivo, "utf8")));
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT")
      console.error("Memória do ESPN ilegível; começando do zero:", mensagem(erro));
    return MEMORIA_VAZIA;
  }
};

/** Grava ao lado e troca de uma vez: uma queda no meio não estraga o arquivo. */
export const gravarMemoria = (arquivo: string, memoria: MemoriaEspn): void => {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(`${arquivo}.novo`, `${JSON.stringify(memoria)}\n`, { mode: 0o644 });
  renameSync(`${arquivo}.novo`, arquivo);
};

const mensagem = (erro: unknown): string => {
  if (!(erro instanceof Error)) return String(erro);
  // O `fetch` esconde o motivo, como "ENOTFOUND", na causa.
  return erro.cause instanceof Error ? `${erro.message}: ${erro.cause.message}` : erro.message;
};

export interface Consultor {
  memoria: () => MemoriaEspn;
  saude: () => {
    ligado: boolean;
    ultimoSucesso: string | null;
    falhasSeguidas: number;
    erro: string | null;
    placares: number;
    mudouEm: string | null;
    avisos: string[];
  };
  /** Uma volta do ciclo. Nunca lança erro. */
  consultar: (agora: Date) => Promise<void>;
  iniciar: () => void;
  parar: () => void;
}

export const criarConsultor = (
  { arquivo, endereco }: { arquivo: string; endereco: string },
  /** A tabela já com os placares conhecidos e as mudanças de data lançadas à mão. */
  partidasAtuais: () => Partida[],
): Consultor => {
  let memoria = lerMemoriaDoDisco(arquivo);
  let gravada = memoria;
  let ultimoSucesso: string | null = null;
  let ultimaCompleta = Number.NEGATIVE_INFINITY;
  let falhasSeguidas = 0;
  let erro: string | null = null;
  let relogio: NodeJS.Timeout | undefined;
  const avisosPorDia = new Map<string, string[]>();

  const lerDoEspn = async (dia: string, agora: Date) => {
    // Um dia por vez: com um intervalo de datas, o ESPN responde uma lista vazia.
    const resposta = await fetch(`${endereco}?dates=${dia.replaceAll("-", "")}`, {
      signal: AbortSignal.timeout(LIMITE_DA_CONSULTA),
    });
    if (!resposta.ok) throw new Error(`o ESPN respondeu ${resposta.status}`);
    const leitura = lerDia(
      await resposta.json(),
      partidasAtuais(),
      ACERVO.clubes,
      APELIDOS_ESPN,
      agora,
    );
    memoria = juntarLeitura(memoria, leitura.placares, agora);
    if (leitura.avisos.join() !== avisosPorDia.get(dia)?.join())
      for (const aviso of leitura.avisos) console.warn(`ESPN: ${aviso}`);
    avisosPorDia.set(dia, leitura.avisos);
  };

  const consultar = async (agora: Date) => {
    const completa = agora.getTime() - ultimaCompleta >= INTERVALO_DA_COMPLETA;
    const dias = (completa ? diasAConsultar : diasEmCampo)(partidasAtuais(), agora);
    const erros: string[] = [];
    for (const dia of dias) {
      try {
        await lerDoEspn(dia, agora);
      } catch (falha) {
        erros.push(`${dia}: ${mensagem(falha)}`);
      }
    }
    erro = erros[0] ?? null;
    if (erro) console.error(`ESPN: ${erros.join("; ")}`);
    // Um dia com defeito não atrasa os outros: só é queda quando nenhum responde.
    if (dias.length > 0 && erros.length === dias.length) falhasSeguidas += 1;
    else {
      falhasSeguidas = 0;
      if (dias.length > 0) ultimoSucesso = agora.toISOString();
      if (completa) ultimaCompleta = agora.getTime();
    }
    if (memoria !== gravada) {
      try {
        gravarMemoria(arquivo, memoria);
        gravada = memoria;
      } catch (falha) {
        // O site segue com o que tem na memória do processo e tenta gravar na próxima volta.
        console.error("Memória do ESPN não gravada:", mensagem(falha));
      }
    }
  };

  const girar = async () => {
    await consultar(new Date());
    relogio = setTimeout(girar, espera(partidasAtuais(), falhasSeguidas, new Date()));
  };

  return {
    memoria: () => memoria,
    saude: () => ({
      ligado: endereco !== "",
      ultimoSucesso,
      falhasSeguidas,
      erro,
      placares: Object.keys(memoria.placares).length,
      mudouEm: memoria.mudouEm,
      avisos: [...avisosPorDia.values()].flat(),
    }),
    consultar,
    iniciar: () => {
      if (endereco) void girar();
    },
    parar: () => clearTimeout(relogio),
  };
};
