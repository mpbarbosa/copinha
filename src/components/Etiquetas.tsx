import type { ReactNode } from "react";

import { semInformacao } from "@/agenda-core";
import type { Canal, Partida, Situacao } from "@/src/types";

interface Aparencia {
  nome: string;
  /** Texto e fundo tingido da mesma cor. */
  cor: string;
}

const ALERTA = "bg-alerta/10 text-alerta";
const SITUACOES: Record<Situacao, Aparencia> = {
  agendado: { nome: "Agendado", cor: "bg-agendado/10 text-agendado" },
  "ao-vivo": { nome: "Ao vivo", cor: "bg-destaque/10 text-destaque" },
  encerrado: { nome: "Encerrado", cor: "bg-tinta-suave/10 text-tinta-suave" },
  adiado: { nome: "Adiado", cor: ALERTA },
  wo: { nome: "W.O.", cor: "bg-perigo/10 text-perigo" },
};

const aparencia = (partida: Partida, agora: Date): Aparencia => {
  if (semInformacao(partida, agora)) return { nome: "Sem placar ainda", cor: ALERTA };
  if (partida.desatualizada) return { nome: "Placar desatualizado", cor: ALERTA };
  return SITUACOES[partida.situacao];
};

export const NOMES_DOS_CANAIS: Record<Canal, string> = {
  paulistao: "YouTube Paulistão",
  cazetv: "CazéTV",
  record: "Record",
  "record-tv-aberta": "Record, TV aberta",
};

interface PropsDaSituacao {
  partida: Partida;
  agora: Date;
}

const Ponto = ({ partida }: { partida: Partida }) => (
  <span
    aria-hidden="true"
    className={`size-2 shrink-0 rounded-full bg-current ${
      partida.situacao === "ao-vivo" && !partida.desatualizada ? "animate-pulse" : ""
    }`}
  />
);

export const EtiquetaDeSituacao = ({ partida, agora }: PropsDaSituacao) => {
  const { nome, cor } = aparencia(partida, agora);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-dados text-[11px] font-bold uppercase leading-none tracking-wider ${cor}`}
    >
      <Ponto partida={partida} />
      {nome}
    </span>
  );
};

/** O alto de um cartão de jogo: a situação e, à direita, quando é. */
export const FaixaDeSituacao = ({
  partida,
  agora,
  children,
}: PropsDaSituacao & { children: ReactNode }) => {
  const { nome, cor } = aparencia(partida, agora);
  return (
    <span
      className={`flex flex-wrap items-center justify-between gap-x-3 border-b border-borda px-4 py-2 font-dados text-[11px] uppercase tracking-widest ${cor}`}
    >
      <span className="flex items-center gap-2">
        <Ponto partida={partida} />
        <span>{nome}</span>
      </span>
      <span>{children}</span>
    </span>
  );
};

export const EtiquetaDeCanal = ({ canal }: { canal: Canal }) => (
  <span className="inline-flex items-center rounded-full border border-borda bg-superficie px-2.5 py-1 font-dados text-[11px] font-bold uppercase leading-none tracking-wider text-tinta">
    {NOMES_DOS_CANAIS[canal]}
  </span>
);
