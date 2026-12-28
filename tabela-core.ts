/**
 * Traduz a tabela da FPF, já extraída para JSON, para os formatos do site.
 *
 * Puro: recebe dados e devolve dados. Nome desconhecido, data impossível ou canal
 * novo lançam erro, porque a entrada é versionada e o erro tem de aparecer nos
 * testes, nunca virar um jogo faltando no ar.
 */

import type { Canal, Clube, Grupo, Partida, Sede } from "@/src/types";

export interface JogoFpf {
  numero: number;
  data: string;
  hora: string;
  mandante: string;
  visitante: string;
  canal: string;
}

export interface GrupoFpf {
  grupo: number;
  sede: string;
  estadio: string;
  jogos: JogoFpf[];
}

export const CANAIS: readonly Canal[] = ["paulistao", "cazetv", "record", "record-tv-aberta"];

const lerCanal = (valor: string): Canal => {
  const canal = CANAIS.find((conhecido) => conhecido === valor);
  if (!canal) throw new Error(`Canal desconhecido: ${valor}`);
  return canal;
};

/** São Paulo está em UTC-3 o ano todo desde o fim do horário de verão, em 2019. */
export const instanteDeBrasilia = (data: string, hora: string): string => {
  const instante = new Date(`${data}T${hora}:00-03:00`);
  if (Number.isNaN(instante.getTime())) throw new Error(`Data inválida: ${data} ${hora}`);
  return instante.toISOString();
};

export const idDaPartidaDeGrupo = (grupo: number, ordem: number): string =>
  `g${String(grupo).padStart(2, "0")}-${ordem}`;

export interface Tabela {
  grupos: Grupo[];
  partidas: Partida[];
}

export const montarTabela = (bruta: GrupoFpf[], clubes: Clube[], sedes: Sede[]): Tabela => {
  const idPorNome = new Map(clubes.map((clube) => [clube.nomeFpf, clube.id]));
  const clubeDe = (nome: string): string => {
    const id = idPorNome.get(nome);
    if (!id) throw new Error(`Clube sem cadastro: ${nome}`);
    return id;
  };

  const grupos: Grupo[] = [];
  const partidas: Partida[] = [];

  for (const { grupo, estadio, jogos } of bruta) {
    const sede = sedes[grupo - 1];
    if (sede?.estadio !== estadio) throw new Error(`Sede do grupo ${grupo} não confere: ${estadio}`);

    const emOrdem = [...jogos].sort((a, b) => a.numero - b.numero);
    const participantes = new Set<string>();

    emOrdem.forEach((jogo, indice) => {
      const mandante = clubeDe(jogo.mandante);
      const visitante = clubeDe(jogo.visitante);
      participantes.add(mandante).add(visitante);
      partidas.push({
        id: idDaPartidaDeGrupo(grupo, indice + 1),
        numeroFpf: jogo.numero,
        fase: "grupos",
        grupo,
        inicio: instanteDeBrasilia(jogo.data, jogo.hora),
        sede: sede.id,
        mandante: { tipo: "clube", clube: mandante },
        visitante: { tipo: "clube", clube: visitante },
        situacao: "agendado",
        gols: null,
        canais: [lerCanal(jogo.canal)],
      });
    });

    grupos.push({ numero: grupo, sede: sede.id, clubes: [...participantes] });
  }

  return { grupos, partidas };
};
