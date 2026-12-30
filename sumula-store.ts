/** Busca as súmulas publicadas pela FPF, uma vez para todos os visitantes, e guarda os gols em disco. */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as pausa } from "node:timers/promises";

import {
  lerMemoriaDasSumulas,
  numeroDaSumula,
  placaresDiferentes,
  SEM_SUMULAS,
  sumulasABuscar,
  type MemoriaDasSumulas,
  type SumulaLida,
} from "@/artilharia-core";
import { ARQUIVO_ESPN } from "@/espn-store";
import { ACERVO } from "@/src/data/acervo";
import type { Partida } from "@/src/types";
import { clubesDaSumula, lerSumula } from "@/sumula-core";

/**
 * A pasta das súmulas, sem barra no fim. Vazio desliga a artilharia.
 *
 * Em 2026 era https://conteudo.fpf.org.br/sumulas/2026/4575. O último número é o da competição
 * na FPF e muda a cada ano: o de 2027 só aparece com as primeiras súmulas (docs/operacao.md).
 */
export const ENDERECO_DAS_SUMULAS = process.env.COPINHA_SUMULAS_URL ?? "";
/** Ao lado da memória do ESPN, a pasta em que o serviço pode escrever. */
export const ARQUIVO_DAS_SUMULAS =
  process.env.COPINHA_SUMULAS_MEMORIA ?? path.join(path.dirname(ARQUIVO_ESPN), "sumulas.json");

const LIMITE_DO_PEDIDO = 15_000;
const TAMANHO_MAXIMO = 1_000_000;
const ENTRE_PEDIDOS = 500;
const ENTRE_VOLTAS = 60_000;

const mensagem = (erro: unknown): string => {
  if (!(erro instanceof Error)) return String(erro);
  return erro.cause instanceof Error ? `${erro.message}: ${erro.cause.message}` : erro.message;
};

const lerDoDisco = (arquivo: string): MemoriaDasSumulas => {
  try {
    return lerMemoriaDasSumulas(JSON.parse(readFileSync(arquivo, "utf8")));
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT")
      console.error("Memória das súmulas ilegível; começando do zero:", mensagem(erro));
    return SEM_SUMULAS;
  }
};

/** Só o dono lê: o arquivo tem o nome completo de atletas, muitos deles menores de idade. */
const gravar = (arquivo: string, memoria: MemoriaDasSumulas): void => {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(`${arquivo}.novo`, `${JSON.stringify(memoria)}\n`, { mode: 0o600 });
  renameSync(`${arquivo}.novo`, arquivo);
};

export interface LeitorDeSumulas {
  ligado: boolean;
  memoria: () => MemoriaDasSumulas;
  saude: () => {
    ligado: boolean;
    lidas: number;
    mudouEm: string | null;
    erro: string | null;
    avisos: string[];
  };
  /** Uma volta do ciclo. Nunca lança erro. */
  buscar: (agora: Date) => Promise<void>;
  iniciar: () => void;
  parar: () => void;
}

export const criarLeitorDeSumulas = (
  { arquivo, endereco }: { arquivo: string; endereco: string },
  partidasAtuais: () => Partida[],
  entrePedidos = ENTRE_PEDIDOS,
): LeitorDeSumulas => {
  const ligado = endereco !== "";
  let memoria = ligado ? lerDoDisco(arquivo) : SEM_SUMULAS;
  let erro: string | null = null;
  let relogio: NodeJS.Timeout | undefined;
  const tentativas = new Map<string, number>();
  const recusadas = new Map<string, string>();

  /** Nulo quando a súmula ainda não foi publicada. */
  const baixar = async (numero: number): Promise<Buffer | null> => {
    const resposta = await fetch(`${endereco}/${numero}.pdf`, {
      signal: AbortSignal.timeout(LIMITE_DO_PEDIDO),
    });
    if (resposta.status === 404) return null;
    if (!resposta.ok) throw new Error(`a FPF respondeu ${resposta.status}`);
    if (Number(resposta.headers.get("content-length")) > TAMANHO_MAXIMO)
      throw new Error("arquivo grande demais para uma súmula");
    return Buffer.from(await resposta.arrayBuffer());
  };

  const traduzir = (pdf: Buffer, partida: Partida, agora: Date): SumulaLida => {
    const sumula = lerSumula(pdf);
    const clubes = clubesDaSumula(sumula, partida, ACERVO.clubes);
    if (typeof clubes === "string") throw new Error(clubes);
    const mesmaOrdem = partida.mandante.tipo === "clube" && partida.mandante.clube === clubes[0];
    const [a, b] = sumula.gols;
    return {
      lidaEm: agora.toISOString(),
      gols: mesmaOrdem ? [a, b] : [b, a],
      autores: sumula.autores
        .filter(({ tipo }) => tipo !== "contra")
        .map(({ lado, nome, apelido, tipo }) => ({
          nome,
          apelido,
          clube: clubes[lado],
          penalti: tipo === "penalti",
        })),
    };
  };

  const buscar = async (agora: Date) => {
    const alvos = sumulasABuscar(partidasAtuais(), memoria, tentativas, agora);
    const lidas: Record<string, SumulaLida> = {};
    for (const [indice, partida] of alvos.entries()) {
      if (indice > 0) await pausa(entrePedidos);
      tentativas.set(partida.id, agora.getTime());
      let pdf: Buffer | null;
      try {
        pdf = await baixar(numeroDaSumula(partida)!);
        erro = null;
      } catch (falha) {
        // Sem insistir nos outros jogos: se a FPF não responde a um, não responde a nenhum.
        erro = `${partida.id}: ${mensagem(falha)}`;
        console.error(`Súmulas: ${erro}`);
        break;
      }
      if (!pdf) continue;
      try {
        lidas[partida.id] = traduzir(pdf, partida, agora);
        recusadas.delete(partida.id);
      } catch (falha) {
        const aviso = `${partida.id}: ${mensagem(falha)}`;
        if (recusadas.get(partida.id) !== aviso) console.warn(`Súmulas: ${aviso}`);
        recusadas.set(partida.id, aviso);
      }
    }
    if (Object.keys(lidas).length === 0) return;
    memoria = { mudouEm: agora.toISOString(), sumulas: { ...memoria.sumulas, ...lidas } };
    try {
      gravar(arquivo, memoria);
    } catch (falha) {
      console.error("Memória das súmulas não gravada:", mensagem(falha));
    }
  };

  const girar = async () => {
    await buscar(new Date());
    relogio = setTimeout(girar, ENTRE_VOLTAS);
  };

  return {
    ligado,
    memoria: () => memoria,
    saude: () => ({
      ligado,
      lidas: Object.keys(memoria.sumulas).length,
      mudouEm: memoria.mudouEm,
      erro,
      avisos: [...recusadas.values(), ...placaresDiferentes(partidasAtuais(), memoria)],
    }),
    buscar,
    iniciar: () => {
      if (ligado) void girar();
    },
    parar: () => clearTimeout(relogio),
  };
};
