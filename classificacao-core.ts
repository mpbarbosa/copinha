/**
 * Classificação de um grupo pelos artigos 13 e 14 do regulamento.
 *
 * Só contam jogos encerrados ou por W.O., e com placar. O que falta para desempatar
 * fica declarado em `pendencia`; a ordem nunca é inventada.
 */

import type { Grupo, Partida, Vaga } from "@/src/types";

export interface Linha {
  clube: string;
  /** Clubes ainda empatados dividem a posição mais alta do empate. */
  posicao: number;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldo: number;
  /** Nulos se faltar a informação de algum jogo do clube. */
  vermelhos: number | null;
  amarelos: number | null;
  /** O que falta informar para desfazer o empate. Só existe com o grupo terminado. */
  pendencia: "cartoes" | "sorteio" | null;
  /** Limites do que ainda é possível. Iguais quando a posição é definitiva. */
  melhorPosicao: number;
  piorPosicao: number;
  situacao: "classificado" | "eliminado" | "em-disputa";
}

type Campanha = Omit<
  Linha,
  "posicao" | "pendencia" | "melhorPosicao" | "piorPosicao" | "situacao"
>;

interface Confronto {
  clubes: [string, string];
  gols: [number, number] | null;
  cartoes: Partida["cartoes"];
}

interface Bloco {
  campanhas: Campanha[];
  pendencia: Linha["pendencia"];
}

const VAGAS = 2;
const SEM_CARTOES: NonNullable<Partida["cartoes"]> = { vermelhos: [0, 0], amarelos: [0, 0] };

const ocupadaPor = (vaga: Vaga, clube: string): boolean =>
  vaga.tipo === "clube" && vaga.clube === clube;

/** Um confronto por par de clubes. Jogo ausente da lista conta como ainda não disputado. */
const confrontosDoGrupo = (grupo: Grupo, partidas: Partida[]): Confronto[] =>
  grupo.clubes.flatMap((clube, indice) =>
    grupo.clubes.slice(indice + 1).map((rival) => {
      const partida = partidas.find(
        ({ grupo: numero, mandante, visitante }) =>
          numero === grupo.numero &&
          [mandante, visitante].some((vaga) => ocupadaPor(vaga, clube)) &&
          [mandante, visitante].some((vaga) => ocupadaPor(vaga, rival)),
      );
      const invertido = partida !== undefined && ocupadaPor(partida.mandante, rival);
      const terminou = partida?.situacao === "encerrado" || partida?.situacao === "wo";
      return {
        clubes: invertido ? [rival, clube] : [clube, rival],
        gols: (terminou && partida?.gols) || null,
        // Num W.O. não houve jogo, logo não houve cartão, salvo informação em contrário.
        cartoes: partida?.cartoes ?? (partida?.situacao === "wo" ? SEM_CARTOES : undefined),
      };
    }),
  );

const campanhaDe = (clube: string, confrontos: Confronto[]): Campanha => {
  const campanha: Campanha = {
    clube,
    pontos: 0,
    jogos: 0,
    vitorias: 0,
    empates: 0,
    derrotas: 0,
    golsPro: 0,
    golsContra: 0,
    saldo: 0,
    vermelhos: 0,
    amarelos: 0,
  };
  for (const { clubes, gols, cartoes } of confrontos) {
    if (!gols || !clubes.includes(clube)) continue;
    const lado = clubes[0] === clube ? 0 : 1;
    const pro = gols[lado];
    const contra = gols[1 - lado]!;
    campanha.jogos += 1;
    campanha.golsPro += pro;
    campanha.golsContra += contra;
    if (pro > contra) campanha.vitorias += 1;
    else if (pro === contra) campanha.empates += 1;
    else campanha.derrotas += 1;
    campanha.vermelhos = somar(campanha.vermelhos, cartoes?.vermelhos[lado]);
    campanha.amarelos = somar(campanha.amarelos, cartoes?.amarelos[lado]);
  }
  campanha.pontos = 3 * campanha.vitorias + campanha.empates;
  campanha.saldo = campanha.golsPro - campanha.golsContra;
  return campanha;
};

const somar = (total: number | null, parcela: number | undefined): number | null =>
  total === null || parcela === undefined ? null : total + parcela;

/** Divide os empatados pelo valor, do maior para o menor, sem mexer em quem segue igual. */
const separar = (campanhas: Campanha[], valor: (campanha: Campanha) => number): Campanha[][] =>
  [...new Set(campanhas.map(valor))]
    .sort((a, b) => b - a)
    .map((nivel) => campanhas.filter((campanha) => valor(campanha) === nivel));

const aplicar = (
  campanhas: Campanha[],
  criterios: ((campanha: Campanha) => number)[],
): Campanha[][] =>
  criterios.reduce(
    (blocos, criterio) => blocos.flatMap((bloco) => separar(bloco, criterio)),
    [campanhas],
  );

const golsNoConfronto = (clube: string, rival: string, confrontos: Confronto[]): number => {
  const jogo = confrontos.find(({ clubes }) => clubes.includes(clube) && clubes.includes(rival));
  return jogo?.gols?.[jogo.clubes[0] === clube ? 0 : 1] ?? 0;
};

/** Alíneas f e g: confronto direto, só entre dois clubes, e sorteio. */
const desempatarSemCartoes = (
  empatados: Campanha[],
  confrontos: Confronto[],
  sorteio: string[],
): Bloco[] => {
  const [a, b] = empatados;
  const porConfronto =
    a && b && empatados.length === 2
      ? separar(empatados, ({ clube }) =>
          golsNoConfronto(clube, clube === a.clube ? b.clube : a.clube, confrontos),
        )
      : [empatados];
  return porConfronto.flatMap((bloco): Bloco[] => {
    if (bloco.length === 1) return [{ campanhas: bloco, pendencia: null }];
    if (!bloco.every(({ clube }) => sorteio.includes(clube)))
      return [{ campanhas: bloco, pendencia: "sorteio" }];
    return separar(bloco, ({ clube }) => -sorteio.indexOf(clube)).map((campanhas) => ({
      campanhas,
      pendencia: null,
    }));
  });
};

/** Artigo 14, na ordem das alíneas. Cada critério só vê quem o anterior deixou empatado. */
const ordenar = (campanhas: Campanha[], confrontos: Confronto[], sorteio: string[]): Bloco[] =>
  aplicar(campanhas, [
    ({ pontos }) => pontos,
    ({ vitorias }) => vitorias,
    ({ saldo }) => saldo,
    ({ golsPro }) => golsPro,
  ]).flatMap((bloco): Bloco[] => {
    if (bloco.length === 1) return [{ campanhas: bloco, pendencia: null }];
    if (bloco.some(({ vermelhos, amarelos }) => vermelhos === null || amarelos === null))
      return [{ campanhas: bloco, pendencia: "cartoes" }];
    return aplicar(bloco, [
      ({ vermelhos }) => -vermelhos!,
      ({ amarelos }) => -amarelos!,
    ]).flatMap((iguais) => desempatarSemCartoes(iguais, confrontos, sorteio));
  });

/** Onde um clube pode terminar, dados os resultados (sem placar) dos jogos restantes. */
interface Projecao {
  pontos: number;
  vitorias: number;
  saldo: [number, number];
  golsPro: [number, number];
  terminou: boolean;
  campanha: Campanha;
}

const projetar = (
  campanha: Campanha,
  restantes: Confronto[],
  resultados: number[],
): Projecao => {
  let [vitorias, empates, derrotas] = [0, 0, 0];
  restantes.forEach(({ clubes }, indice) => {
    if (!clubes.includes(campanha.clube)) return;
    // Resultado: 0 vence o mandante, 1 vence o visitante, 2 empate.
    if (resultados[indice] === 2) empates += 1;
    else if (clubes[resultados[indice]!] === campanha.clube) vitorias += 1;
    else derrotas += 1;
  });
  const terminou = vitorias + empates + derrotas === 0;
  return {
    pontos: campanha.pontos + 3 * vitorias + empates,
    vitorias: campanha.vitorias + vitorias,
    // Quem vence pode golear e quem perde pode ser goleado: o saldo só tem um lado certo.
    saldo: [
      derrotas ? -Infinity : campanha.saldo + vitorias,
      vitorias ? Infinity : campanha.saldo - derrotas,
    ],
    golsPro: [campanha.golsPro + vitorias, terminou ? campanha.golsPro : Infinity],
    terminou,
    campanha,
  };
};

/** `a` termina à frente de `b` seja qual for o placar dos jogos restantes. */
const certamenteAFrente = (a: Projecao, b: Projecao): boolean => {
  if (a.pontos !== b.pontos) return a.pontos > b.pontos;
  if (a.vitorias !== b.vitorias) return a.vitorias > b.vitorias;
  if (a.saldo[0] !== b.saldo[1]) return a.saldo[0] > b.saldo[1];
  if (a.golsPro[0] !== b.golsPro[1]) return a.golsPro[0] > b.golsPro[1];
  if (!a.terminou || !b.terminou) return false;
  const [x, y] = [a.campanha, b.campanha];
  if (x.vermelhos === null || x.amarelos === null) return false;
  if (y.vermelhos === null || y.amarelos === null) return false;
  if (x.vermelhos !== y.vermelhos) return x.vermelhos < y.vermelhos;
  return x.amarelos < y.amarelos;
};

/** Todas as combinações de resultado: no máximo 3^6 = 729. */
const cenarios = (jogos: number): number[][] =>
  jogos === 0
    ? [[]]
    : cenarios(jogos - 1).flatMap((anterior) => [0, 1, 2].map((r) => [...anterior, r]));

/**
 * Melhor e pior posição de cada clube. Na dúvida o intervalo fica mais largo, nunca
 * mais estreito: "classificado" e "eliminado" só aparecem quando são certos.
 */
const limites = (campanhas: Campanha[], restantes: Confronto[]): Map<string, [number, number]> => {
  const faixas = new Map<string, [number, number]>();
  for (const resultados of cenarios(restantes.length)) {
    const projecoes = campanhas.map((campanha) => projetar(campanha, restantes, resultados));
    for (const projecao of projecoes) {
      const { clube } = projecao.campanha;
      const melhor = 1 + projecoes.filter((outra) => certamenteAFrente(outra, projecao)).length;
      const pior =
        projecoes.length - projecoes.filter((outra) => certamenteAFrente(projecao, outra)).length;
      const [antes, depois] = faixas.get(clube) ?? [melhor, pior];
      faixas.set(clube, [Math.min(antes, melhor), Math.max(depois, pior)]);
    }
  }
  return faixas;
};

/**
 * A tabela do grupo. `sorteio` traz os clubes na ordem sorteada pela FPF e só vale
 * para quem continuar empatado depois de todos os outros critérios.
 */
export const classificarGrupo = (
  grupo: Grupo,
  partidas: Partida[],
  sorteio: string[] = [],
): Linha[] => {
  const confrontos = confrontosDoGrupo(grupo, partidas);
  const campanhas = grupo.clubes.map((clube) => campanhaDe(clube, confrontos));
  const restantes = confrontos.filter(({ gols }) => !gols);
  const terminado = restantes.length === 0;
  const faixas = terminado ? null : limites(campanhas, restantes);

  let acima = 0;
  return ordenar(campanhas, confrontos, sorteio).flatMap(({ campanhas: bloco, pendencia }) => {
    const posicao = acima + 1;
    acima += bloco.length;
    return bloco.map((campanha): Linha => {
      const [melhorPosicao, piorPosicao] = faixas?.get(campanha.clube) ?? [posicao, acima];
      return {
        ...campanha,
        posicao,
        pendencia: terminado ? pendencia : null,
        melhorPosicao,
        piorPosicao,
        situacao:
          piorPosicao <= VAGAS
            ? "classificado"
            : melhorPosicao > VAGAS
              ? "eliminado"
              : "em-disputa",
      };
    });
  });
};
