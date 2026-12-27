/** Regras puras sobre clubes. */

import type { Clube } from "@/src/types";

const LIGACOES = new Set(["de", "do", "da", "dos", "das"]);

/**
 * Até três letras para o escudo de reserva: "XV de Jaú" vira "XJ" e "Corinthians",
 * "COR". Não identifica o clube (Coritiba também é "COR"): o nome vai sempre ao lado.
 */
export const iniciais = (nome: string): string => {
  const partes = nome.split(/[\s/-]+/).filter((palavra) => palavra && !LIGACOES.has(palavra));
  const letras =
    partes.length === 1
      ? partes[0].slice(0, 3)
      : partes.slice(0, 3).map((palavra) => palavra[0]).join("");
  return letras.toLocaleUpperCase("pt-BR");
};

/** Palavras sem acento nem maiúsculas: "XV de Jaú" vira ["xv", "de", "jau"]. */
export const palavras = (texto: string): string[] =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Cada palavra buscada tem de iniciar alguma palavra do texto. Busca vazia aceita tudo. */
export const textoCorresponde = (texto: string, busca: string): boolean => {
  const doTexto = palavras(texto);
  return palavras(busca).every((termo) => doTexto.some((palavra) => palavra.startsWith(termo)));
};

/** Busca pelo nome no site, pelo nome da FPF ou pela UF. */
export const clubeCorresponde = (clube: Clube, busca: string): boolean =>
  textoCorresponde(`${clube.nome} ${clube.nomeFpf}`, busca);

export const porNome = (a: Clube, b: Clube): number =>
  a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf);
