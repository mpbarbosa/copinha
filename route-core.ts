/**
 * Endereço ↔ rota. Puro: o servidor usa para decidir o status e o título, e o
 * cliente para escolher a tela, então os dois nunca discordam.
 */

import { VISTAS, type Vista } from "@/chave-core";
import type { Clube, Grupo, Partida, Sede } from "@/src/types";

export type Rota =
  | { secao: "inicio" }
  | { secao: "ao-vivo" }
  /** Sem dia, a tela escolhe o dia de hoje: o link continua útil amanhã. */
  | { secao: "jogos"; dia: string | null }
  | { secao: "grupos" }
  | { secao: "grupo"; numero: number }
  /** Sem vista, a tela escolhe: o setor do meu time ou, no fim, a fase final. */
  | { secao: "mata-mata"; vista: Vista | null }
  | { secao: "campeao" }
  | { secao: "artilharia" }
  | { secao: "clubes" }
  | { secao: "clube"; id: string }
  | { secao: "partida"; id: string }
  | { secao: "sedes" }
  | { secao: "sede"; id: string }
  | { secao: "nao-encontrada" };

const NAO_ENCONTRADA: Rota = { secao: "nao-encontrada" };

export const PRIMEIRO_DIA = "2027-01-02";
export const ULTIMO_DIA = "2027-01-25";

const ehDiaDoTorneio = (valor: string): boolean =>
  /^2027-01-\d\d$/.test(valor) && valor >= PRIMEIRO_DIA && valor <= ULTIMO_DIA;

/** Trechos do caminho, ou nulo se algum tiver escape inválido, como `/clube/%`. */
const trechos = (caminho: string): string[] | null => {
  try {
    return caminho.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
};

export const lerRota = (caminho: string): Rota => {
  const partes = trechos(caminho);
  if (!partes || partes.length > 2) return NAO_ENCONTRADA;
  const [secao, item] = partes;

  if (item === undefined) {
    switch (secao) {
      case undefined:
        return { secao: "inicio" };
      case "jogos":
        return { secao: "jogos", dia: null };
      case "ao-vivo":
      case "grupos":
      case "clubes":
      case "sedes":
      case "campeao":
      case "artilharia":
        return { secao };
      case "mata-mata":
        return { secao, vista: null };
      default:
        return NAO_ENCONTRADA;
    }
  }

  switch (secao) {
    case "jogos":
      return ehDiaDoTorneio(item) ? { secao, dia: item } : NAO_ENCONTRADA;
    case "mata-mata": {
      const vista = VISTAS.find((opcao) => String(opcao) === item);
      return vista ? { secao, vista } : NAO_ENCONTRADA;
    }
    case "grupo":
      return /^[1-9]\d?$/.test(item) ? { secao, numero: Number(item) } : NAO_ENCONTRADA;
    case "clube":
    case "partida":
    case "sede":
      return { secao, id: item };
    default:
      return NAO_ENCONTRADA;
  }
};

export const formatarRota = (rota: Rota): string => {
  switch (rota.secao) {
    case "inicio":
    case "nao-encontrada":
      return "/";
    case "jogos":
      return rota.dia ? `/jogos/${rota.dia}` : "/jogos";
    case "mata-mata":
      return rota.vista ? `/mata-mata/${rota.vista}` : "/mata-mata";
    case "grupo":
      return `/grupo/${rota.numero}`;
    case "clube":
    case "partida":
    case "sede":
      return `/${rota.secao}/${encodeURIComponent(rota.id)}`;
    default:
      return `/${rota.secao}`;
  }
};

export interface Acervo {
  clubes: Clube[];
  grupos: Grupo[];
  partidas: Partida[];
  sedes: Sede[];
}

/** Troca por "não encontrada" a rota bem formada que aponta para algo inexistente. */
export const resolverRota = (caminho: string, acervo: Acervo): Rota => {
  const rota = lerRota(caminho);
  const existe = (() => {
    switch (rota.secao) {
      case "grupo":
        return acervo.grupos.some((grupo) => grupo.numero === rota.numero);
      case "clube":
        return acervo.clubes.some((clube) => clube.id === rota.id);
      case "partida":
        return acervo.partidas.some((partida) => partida.id === rota.id);
      case "sede":
        return acervo.sedes.some((sede) => sede.id === rota.id);
      default:
        return true;
    }
  })();
  return existe ? rota : NAO_ENCONTRADA;
};

/** A aba do menu a que a rota pertence; partida e artilharia não pertencem a nenhuma. */
export const abaDaRota = (rota: Rota): Rota["secao"] | null => {
  switch (rota.secao) {
    case "grupo":
      return "grupos";
    case "clube":
      return "clubes";
    case "sede":
      return "sedes";
    case "campeao":
      return "mata-mata";
    case "partida":
    case "artilharia":
    case "nao-encontrada":
      return null;
    default:
      return rota.secao;
  }
};
