/**
 * O mata-mata pelos artigos 5º a 10 e 12 do regulamento: 63 partidas em árvore fixa.
 *
 * Uma vaga só recebe clube quando ele é certo. Quem a ocuparia se o grupo acabasse agora
 * vai à parte, como provisório, para nenhuma tela confundir os dois.
 */

import { classificarGrupo } from "@/classificacao-core";
import type { Fase, Grupo, Manual, Partida, Provisorios, Vaga } from "@/src/types";

const GRUPOS = 32;

/** As fases do mata-mata: a primeira partida e os dias que a tabela da FPF reserva a ela. */
const FASES: readonly { fase: Fase; primeira: number; dias: readonly string[] }[] = [
  { fase: "fase2", primeira: 1, dias: ["2027-01-12", "2027-01-13"] },
  { fase: "fase3", primeira: 33, dias: ["2027-01-14", "2027-01-15"] },
  { fase: "oitavas", primeira: 49, dias: ["2027-01-16", "2027-01-17"] },
  { fase: "quartas", primeira: 57, dias: ["2027-01-18", "2027-01-19"] },
  { fase: "semi", primeira: 61, dias: ["2027-01-21", "2027-01-22"] },
  { fase: "final", primeira: 63, dias: ["2027-01-25"] },
];

/** Os dias em que a fase pode ter jogo. Vazio na de grupos, em que todo jogo já tem data. */
export const diasDaFase = (fase: Fase): readonly string[] =>
  FASES.find((item) => item.fase === fase)?.dias ?? [];

export const idDoMataMata = (numero: number): string => `mm-${String(numero).padStart(2, "0")}`;

const montarPartida = (numero: number, mandante: Vaga, visitante: Vaga): Partida => ({
  id: idDoMataMata(numero),
  fase: FASES.filter(({ primeira }) => primeira <= numero).at(-1)!.fase,
  // A FPF publica data, sede e canal a cada fase.
  inicio: null,
  sede: null,
  mandante,
  visitante,
  situacao: "agendado",
  gols: null,
  canais: [],
});

/** O inverso de `idDoMataMata`; nulo num jogo de grupo. */
export const numeroNaChave = ({ id, fase }: Pick<Partida, "id" | "fase">): number | null =>
  fase === "grupos" ? null : Number(id.replace("mm-", ""));

/** Um dos oito setores, de quatro grupos cada, ou das quartas em diante. */
export type Vista = number | "final";
export const VISTAS: readonly Vista[] = [1, 2, 3, 4, 5, 6, 7, 8, "final"];

/** Toda vista tem a mesma forma: quatro jogos levam a dois, e dois levam a um. */
export const idsDaVista = (vista: Vista): string[][] => {
  const [quatro, dois, um] =
    vista === "final" ? [57, 61, 63] : [4 * vista - 3, 2 * vista + 31, vista + 48];
  return [
    [quatro!, quatro! + 1, quatro! + 2, quatro! + 3],
    [dois!, dois! + 1],
    [um!],
  ].map((numeros) => numeros.map(idDoMataMata));
};

export const vistaDaPartida = (id: string): Vista =>
  VISTAS.find((vista) => idsDaVista(vista).flat().includes(id)) ?? "final";

export const setorDoGrupo = (grupo: number): Vista => Math.ceil(grupo / 4);

/** O jogo que a vencedora disputa em seguida; nulo depois da final. */
export const proximaNaChave = (id: string): string | null =>
  CHAVE.find(({ mandante, visitante }) =>
    [mandante, visitante].some((vaga) => vaga.tipo === "vencedor" && vaga.partida === id),
  )?.id ?? null;

/** Artigo 5º: o 1º de cada grupo enfrenta o 2º do grupo vizinho (1 com 2, 3 com 4...). */
const segundaFase = Array.from({ length: GRUPOS }, (_, indice) => {
  const grupo = indice + 1;
  const vizinho = grupo % 2 === 1 ? grupo + 1 : grupo - 1;
  return montarPartida(
    grupo,
    { tipo: "grupo", grupo, posicao: 1 },
    { tipo: "grupo", grupo: vizinho, posicao: 2 },
  );
});

/** Artigos 6º a 10: as vencedoras se enfrentam duas a duas, na ordem dos números. */
const demaisFases = Array.from({ length: GRUPOS - 1 }, (_, indice) =>
  montarPartida(
    GRUPOS + 1 + indice,
    { tipo: "vencedor", partida: idDoMataMata(2 * indice + 1) },
    { tipo: "vencedor", partida: idDoMataMata(2 * indice + 2) },
  ),
);

/** As 63 partidas, da 01 à 63 do regulamento. Toda vaga aponta para algo anterior. */
export const CHAVE: readonly Partida[] = [...segundaFase, ...demaisFases];

/**
 * Quem passou. Nulo enquanto não dá para afirmar: jogo sem terminar, clube indefinido ou
 * empate sem os pênaltis, que o ESPN às vezes omite. O empate nunca é decidido por palpite.
 */
export const vencedorDe = ({
  mandante,
  visitante,
  situacao,
  gols,
  penaltis,
}: Partida): string | null => {
  if (situacao !== "encerrado" && situacao !== "wo") return null;
  if (mandante.tipo !== "clube" || visitante.tipo !== "clube" || !gols) return null;
  const [a, b] = gols[0] === gols[1] ? (penaltis ?? gols) : gols;
  if (a === b) return null;
  return a > b ? mandante.clube : visitante.clube;
};

/** Partidas que acabaram sem dizer quem passou: falta alguém lançar os pênaltis ou o placar. */
export const semVencedor = (partidas: Partida[]): string[] =>
  partidas
    .filter(
      (partida) =>
        partida.fase !== "grupos" &&
        (partida.situacao === "encerrado" || partida.situacao === "wo") &&
        !vencedorDe(partida),
    )
    .map(({ id }) => id);

export interface ChaveResolvida {
  /** Com o clube no lugar de cada vaga já definida; o resto segue como veio. */
  partidas: Partida[];
  provisorios: Record<string, Provisorios>;
}

/**
 * Ocupa as vagas do mata-mata. `partidas` traz grupos e chave, já com placares.
 * Clube empatado, à espera de cartões ou sorteio, não ocupa vaga nem como provisório.
 */
export const resolverChave = (
  partidas: Partida[],
  grupos: Grupo[],
  sorteios: Manual["sorteios"],
): ChaveResolvida => {
  const tabelas = new Map(
    grupos.map((grupo) => [
      grupo.numero,
      classificarGrupo(grupo, partidas, sorteios[grupo.numero]),
    ]),
  );

  const doGrupo = (numero: number, posicao: number): { clube: string; certo: boolean } | null => {
    const linhas = tabelas.get(numero) ?? [];
    const certa = linhas.find(
      ({ melhorPosicao, piorPosicao }) => melhorPosicao === posicao && piorPosicao === posicao,
    );
    if (certa) return { clube: certa.clube, certo: true };
    // Uma posição dividida ainda não é de ninguém.
    const [unica, ...divide] = linhas.filter((linha) => linha.posicao === posicao);
    return unica && divide.length === 0 ? { clube: unica.clube, certo: false } : null;
  };

  const resolvidas = new Map<string, Partida>();
  const provisorios: ChaveResolvida["provisorios"] = {};

  // Em ordem: a vencedora de uma partida anterior já está resolvida quando chega a sua vez.
  for (const partida of partidas) {
    const ocupar = (lado: "mandante" | "visitante"): Vaga => {
      const vaga = partida[lado];
      if (vaga.tipo === "clube") return vaga;
      if (vaga.tipo === "vencedor") {
        const origem = resolvidas.get(vaga.partida);
        const clube = origem ? vencedorDe(origem) : null;
        return clube ? { tipo: "clube", clube } : vaga;
      }
      const ocupante = doGrupo(vaga.grupo, vaga.posicao);
      if (!ocupante) return vaga;
      if (ocupante.certo) return { tipo: "clube", clube: ocupante.clube };
      provisorios[partida.id] = { ...provisorios[partida.id], [lado]: ocupante.clube };
      return vaga;
    };
    const resolvida =
      partida.fase === "grupos"
        ? partida
        : { ...partida, mandante: ocupar("mandante"), visitante: ocupar("visitante") };
    resolvidas.set(partida.id, resolvida);
  }
  return { partidas: [...resolvidas.values()], provisorios };
};
