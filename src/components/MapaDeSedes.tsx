import type { MouseEvent, ReactNode } from "react";

import {
  alturaDoMapa,
  LARGURA_DO_MAPA,
  noRecorte,
  projetar,
  RECORTES,
  sedeMaisPerto,
  tracado,
  type NomeDoRecorte,
} from "@/mapa-core";
import contornos from "@/src/data/mapa-sp.json";
import type { Sede } from "@/src/types";

const { estado: ESTADO, capital: CAPITAL } = RECORTES;

const CONTORNO_DO_ESTADO = tracado(contornos.estado, ESTADO);
const MUNICIPIOS = Object.entries(contornos.capital).map(([nome, contorno]) => ({
  nome,
  d: tracado(contorno, CAPITAL),
}));

const AreaDaCapital = () => {
  const [x, y] = projetar(CAPITAL.oeste, CAPITAL.norte, ESTADO);
  const [direita, base] = projetar(CAPITAL.leste, CAPITAL.sul, ESTADO);
  return (
    <rect
      x={x}
      y={y}
      width={direita - x}
      height={base - y}
      className="fill-none stroke-tinta-suave"
      strokeDasharray="3 2"
    />
  );
};

interface Props {
  recorte: NomeDoRecorte;
  sedes: Sede[];
  escolhida: Sede;
  aoEscolher: (sede: Sede) => void;
}

/**
 * Decorativo para leitores de tela e teclado: a lista de sedes ao lado faz o mesmo.
 * Um toque em qualquer lugar escolhe a sede mais próxima.
 */
export const MapaDeSedes = ({ recorte: nome, sedes, escolhida, aoEscolher }: Props) => {
  const recorte = RECORTES[nome];
  const altura = alturaDoMapa(recorte);

  const escolher = (evento: MouseEvent<SVGSVGElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const unidade = LARGURA_DO_MAPA / caixa.width;
    const toque = [
      (evento.clientX - caixa.left) * unidade,
      (evento.clientY - caixa.top) * unidade,
    ] as const;
    const sede = sedeMaisPerto(sedes, toque, recorte);
    if (sede) aoEscolher(sede);
  };

  const ponto = (sede: Sede): ReactNode => {
    const [cx, cy] = projetar(sede.posicao.longitude, sede.posicao.latitude, recorte);
    const ativa = sede.id === escolhida.id;
    const nomeADireita = cx < LARGURA_DO_MAPA / 2;
    return (
      <g key={sede.id} data-sede={sede.id} data-ativa={ativa || undefined}>
        <circle
          cx={cx}
          cy={cy}
          r={ativa ? 8 : 5}
          className={`stroke-superficie ${ativa ? "fill-perigo" : "fill-destaque"}`}
          strokeWidth={ativa ? 2 : 1.5}
        />
        {ativa && (
          <text
            x={cx + (nomeADireita ? 13 : -13)}
            y={cy + 6}
            textAnchor={nomeADireita ? "start" : "end"}
            className="fill-tinta stroke-superficie font-texto text-[17px] font-bold"
            strokeWidth="4"
            paintOrder="stroke"
          >
            {sede.nome}
          </text>
        )}
      </g>
    );
  };

  // A escolhida por último, para ficar por cima das vizinhas.
  const emOrdem = sedes
    .filter((sede) => noRecorte(sede, recorte))
    .sort((a, b) => Number(a.id === escolhida.id) - Number(b.id === escolhida.id));

  return (
    <svg
      viewBox={`0 0 ${LARGURA_DO_MAPA} ${altura}`}
      aria-hidden="true"
      onClick={escolher}
      className="block w-full cursor-pointer"
    >
      {nome === "estado" ? (
        <>
          <path d={CONTORNO_DO_ESTADO} className="fill-trilho stroke-borda" strokeWidth="1.5" />
          <AreaDaCapital />
        </>
      ) : (
        MUNICIPIOS.map(({ nome: municipio, d }) => (
          <path
            key={municipio}
            d={d}
            className={`stroke-borda ${municipio === "São Paulo" ? "fill-borda" : "fill-trilho"}`}
            strokeWidth="1.5"
          />
        ))
      )}
      {emOrdem.map(ponto)}
    </svg>
  );
};
