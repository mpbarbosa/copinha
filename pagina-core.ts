/** Título de cada página, igual no servidor (prévia de link) e no cliente. */

import { diasDaFase, numeroNaChave, type Vista } from "@/chave-core";
import type { Acervo, Rota } from "@/route-core";
import type { Fase, Partida, Vaga } from "@/src/types";

/** Nome ainda em aberto no plano (seção 11); trocar aqui muda o site inteiro. */
export const NOME_DO_SITE = "Copinha 2027";
/** A prévia de link só aceita endereço completo. */
export const ENDERECO_DO_SITE = "https://copinha.mpbarbosa.com";

export const diaCurto = (dia: string): string => {
  const [, mes, numero] = dia.split("-");
  return `${numero}/${mes}`;
};

export const NOMES_DAS_FASES: Record<Fase, string> = {
  grupos: "Fase de grupos",
  fase2: "2ª fase",
  fase3: "3ª fase",
  oitavas: "Oitavas de final",
  quartas: "Quartas de final",
  semi: "Semifinal",
  final: "Final",
};

/** Onde o clube parou. Quem perde a final é o vice. */
export const fraseDeEliminacao = (fase: Fase): string => {
  if (fase === "final") return "Vice-campeão da Copinha 2027.";
  const plural = fase === "oitavas" || fase === "quartas";
  const nome = NOMES_DAS_FASES[fase];
  return `Eliminado ${plural ? "nas" : "na"} ${nome.charAt(0).toLowerCase()}${nome.slice(1)}.`;
};

/** "grupos 1 e 2" ou "grupos 5 a 8". */
export const nomeDosGrupos = ([primeiro, ultimo]: [number, number]): string =>
  `grupos ${primeiro} ${ultimo - primeiro > 1 ? "a" : "e"} ${ultimo}`;

/** "Grupo 8" ou "2ª fase, partida 1". A final é uma só. */
export const lugarNoTorneio = (partida: Partida): string => {
  const numero = numeroNaChave(partida);
  if (numero === null) return `Grupo ${partida.grupo}`;
  const fase = NOMES_DAS_FASES[partida.fase];
  return partida.fase === "final" ? fase : `${fase}, partida ${numero}`;
};

/** Os dias que a FPF reserva à fase: "12 ou 13/01". */
export const diasReservados = (fase: Fase): string => {
  const [primeiro, segundo] = diasDaFase(fase).map(diaCurto);
  return segundo ? `${primeiro!.slice(0, 2)} ou ${segundo}` : (primeiro ?? "");
};

export const nomeDaVista = (vista: Vista): string =>
  vista === "final" ? "Fase final" : `Grupos ${4 * vista - 3} a ${4 * vista}`;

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
      return rota.vista ? `Mata-mata: ${nomeDaVista(rota.vista).toLowerCase()}` : "Mata-mata";
    case "clubes":
      return "Clubes";
    case "sedes":
      return "Sedes";
    case "campeao":
      return "Campeão";
    case "artilharia":
      return "Artilharia";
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

export const escaparHtml = (texto: string): string =>
  texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Troca o `<title>` da página servida. Função no replace: `$` no nome é literal. */
export const comTitulo = (html: string, titulo: string): string =>
  html.replace(/<title>.*?<\/title>/s, () => `<title>${escaparHtml(titulo)}</title>`);

export interface Previa {
  titulo: string;
  descricao: string;
  /** Caminhos a partir da raiz do site. */
  pagina: string;
  imagem: string;
  largura: number;
  altura: number;
}

/** Põe na página o que os aplicativos leem para montar a prévia do link. */
export const comPrevia = (html: string, previa: Previa): string => {
  const etiquetas = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", NOME_DO_SITE],
    ["property", "og:locale", "pt_BR"],
    ["property", "og:title", previa.titulo],
    ["property", "og:description", previa.descricao],
    ["property", "og:url", ENDERECO_DO_SITE + previa.pagina],
    ["property", "og:image", ENDERECO_DO_SITE + previa.imagem],
    ["property", "og:image:type", "image/png"],
    ["property", "og:image:width", String(previa.largura)],
    ["property", "og:image:height", String(previa.altura)],
    ["property", "og:image:alt", `${previa.titulo}. ${previa.descricao}`],
    ["name", "twitter:card", "summary_large_image"],
  ].map(([tipo, nome, valor]) => `<meta ${tipo}="${nome}" content="${escaparHtml(valor!)}" />`);
  return html.replace("</head>", () => `${etiquetas.join("\n    ")}\n  </head>`);
};
