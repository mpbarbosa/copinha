/** Título de cada página, igual no servidor (prévia de link) e no cliente. */

import type { Acervo, Rota } from "@/route-core";
import type { Partida, Vaga } from "@/src/types";

/** Nome ainda em aberto no plano (seção 11); trocar aqui muda o site inteiro. */
export const NOME_DO_SITE = "Copinha 2027";

export const diaCurto = (dia: string): string => {
  const [, mes, numero] = dia.split("-");
  return `${numero}/${mes}`;
};

export const nomeDaVaga = (vaga: Vaga, acervo: Pick<Acervo, "clubes">): string => {
  switch (vaga.tipo) {
    case "clube":
      return acervo.clubes.find((clube) => clube.id === vaga.clube)?.nome ?? vaga.clube;
    case "grupo":
      return `${vaga.posicao}º do grupo ${vaga.grupo}`;
    case "vencedor":
      return `Vencedor da partida ${Number(vaga.partida.replace("mm-", ""))}`;
  }
};

export const nomeDaPartida = (partida: Partida, acervo: Pick<Acervo, "clubes">): string =>
  `${nomeDaVaga(partida.mandante, acervo)} x ${nomeDaVaga(partida.visitante, acervo)}`;

/** O título da tela, sem o nome do site. Espera uma rota já resolvida. */
export const tituloDaRota = (rota: Rota, acervo: Acervo): string => {
  switch (rota.secao) {
    case "inicio":
      return "Início";
    case "ao-vivo":
      return "Ao vivo";
    case "jogos":
      return rota.dia ? `Jogos de ${diaCurto(rota.dia)}` : "Jogos";
    case "grupos":
      return "Grupos";
    case "grupo":
      return `Grupo ${rota.numero}`;
    case "mata-mata":
      return "Mata-mata";
    case "clubes":
      return "Clubes";
    case "clube":
      return acervo.clubes.find((clube) => clube.id === rota.id)?.nome ?? "Clube";
    case "partida": {
      const partida = acervo.partidas.find((item) => item.id === rota.id);
      return partida ? nomeDaPartida(partida, acervo) : "Partida";
    }
    case "sede": {
      const sede = acervo.sedes.find((item) => item.id === rota.id);
      return sede ? `Sede: ${sede.nome}` : "Sede";
    }
    case "nao-encontrada":
      return "Página não encontrada";
  }
};

export const tituloDoDocumento = (rota: Rota, acervo: Acervo): string =>
  rota.secao === "inicio" ? NOME_DO_SITE : `${tituloDaRota(rota, acervo)} · ${NOME_DO_SITE}`;

const escaparHtml = (texto: string): string =>
  texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Troca o `<title>` da página servida. Função no replace: `$` no nome é literal. */
export const comTitulo = (html: string, titulo: string): string =>
  html.replace(/<title>.*?<\/title>/s, () => `<title>${escaparHtml(titulo)}</title>`);
