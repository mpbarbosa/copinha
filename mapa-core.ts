/** Do globo ao desenho: onde cada sede cai no mapa do estado ou no da Grande São Paulo. */

import type { Sede } from "@/src/types";

export type Ponto = readonly [x: number, y: number];

export interface Recorte {
  oeste: number;
  sul: number;
  leste: number;
  norte: number;
}

export type NomeDoRecorte = "estado" | "capital";

export const RECORTES: Record<NomeDoRecorte, Recorte> = {
  estado: { oeste: -53.2, sul: -25.4, leste: -44.1, norte: -19.7 },
  /** O mesmo de `scripts/extrair-mapa.py`. */
  capital: { oeste: -47, sul: -23.78, leste: -46.14, norte: -23.36 },
};

/** Largura dos dois desenhos, em unidades do SVG. */
export const LARGURA_DO_MAPA = 500;

/** Um grau de longitude é mais curto que um de latitude longe do equador. */
const achatamento = ({ sul, norte }: Recorte): number =>
  Math.cos((((sul + norte) / 2) * Math.PI) / 180);

const escala = (recorte: Recorte): number =>
  LARGURA_DO_MAPA / ((recorte.leste - recorte.oeste) * achatamento(recorte));

export const alturaDoMapa = (recorte: Recorte): number =>
  Math.round((recorte.norte - recorte.sul) * escala(recorte));

export const projetar = (longitude: number, latitude: number, recorte: Recorte): Ponto => [
  (longitude - recorte.oeste) * achatamento(recorte) * escala(recorte),
  (recorte.norte - latitude) * escala(recorte),
];

/** O contorno, `[longitude, latitude][]`, como atributo `d` de um `<path>`. */
export const tracado = (contorno: number[][], recorte: Recorte): string =>
  `M${contorno
    .map(([longitude, latitude]) =>
      projetar(longitude!, latitude!, recorte)
        .map((valor) => valor.toFixed(1))
        .join(" "),
    )
    .join("L")}Z`;

export const noRecorte = ({ posicao: { latitude, longitude } }: Sede, recorte: Recorte): boolean =>
  longitude > recorte.oeste &&
  longitude < recorte.leste &&
  latitude > recorte.sul &&
  latitude < recorte.norte;

/** A sede mais perto do toque: os pontos são pequenos demais para acertar com o dedo. */
export const sedeMaisPerto = (sedes: Sede[], [x, y]: Ponto, recorte: Recorte): Sede | null => {
  let perto: Sede | null = null;
  let menor = Infinity;
  for (const sede of sedes) {
    const [sx, sy] = projetar(sede.posicao.longitude, sede.posicao.latitude, recorte);
    const distancia = Math.hypot(sx - x, sy - y);
    if (distancia < menor) [perto, menor] = [sede, distancia];
  }
  return perto;
};
