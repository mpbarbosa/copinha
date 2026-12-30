/**
 * Confere uma pasta de súmulas da FPF antes de ligar a artilharia. Só lê, e nada fica em disco.
 *
 * Uso:  npx tsx scripts/conferir-sumulas.ts <endereço da pasta> [primeiro] [último]
 *
 * A edição de 2026 inteira serve de ensaio do leitor:
 *       npx tsx scripts/conferir-sumulas.ts https://conteudo.fpf.org.br/sumulas/2026/4575 1 255
 */

import { setTimeout as pausa } from "node:timers/promises";

import { lerSumula } from "@/sumula-core";

const [endereco, primeiro = "1", ultimo = "10"] = process.argv.slice(2);
if (!endereco || !/^\d+$/.test(primeiro) || !/^\d+$/.test(ultimo)) {
  console.error("Uso: npx tsx scripts/conferir-sumulas.ts <endereço da pasta> [primeiro] [último]");
  process.exit(2);
}

let lidas = 0;
let gols = 0;
let ausentes = 0;
const recusadas: string[] = [];
for (let numero = Number(primeiro); numero <= Number(ultimo); numero++) {
  const resposta = await fetch(`${endereco.replace(/\/$/, "")}/${numero}.pdf`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (resposta.status === 404) ausentes++;
  else if (!resposta.ok) {
    console.error(`A FPF respondeu ${resposta.status} ao jogo ${numero}; parando.`);
    process.exit(1);
  } else
    try {
      const sumula = lerSumula(Buffer.from(await resposta.arrayBuffer()));
      if (sumula.numero !== numero) throw new Error(`é do jogo ${sumula.numero}`);
      if (lidas++ < 3) console.log(`${numero}: ${sumula.dia}, ${sumula.equipes.join(" x ")}, ${sumula.gols.join(" x ")}`);
      gols += sumula.autores.length;
    } catch (erro) {
      recusadas.push(`${numero}: ${erro instanceof Error ? erro.message : erro}`);
    }
  await pausa(100);
}
console.log(`Lidas: ${lidas}. Gols: ${gols}. Ainda não publicadas: ${ausentes}. Recusadas: ${recusadas.length}.`);
for (const motivo of recusadas) console.log(`  ${motivo}`);
process.exit(recusadas.length > 0 || lidas === 0 ? 1 : 0);
