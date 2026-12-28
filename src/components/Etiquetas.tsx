import type { ReactNode } from "react";

import { semInformacao } from "@/agenda-core";
import type { Canal, Partida, Situacao } from "@/src/types";

const SITUACOES: Record<Situacao, { nome: string; cor: string }> = {
  agendado: { nome: "Agendado", cor: "text-tinta-suave" },
  "ao-vivo": { nome: "Ao vivo", cor: "text-destaque" },
  encerrado: { nome: "Encerrado", cor: "text-tinta-suave" },
  adiado: { nome: "Adiado", cor: "text-alerta" },
  wo: { nome: "W.O.", cor: "text-perigo" },
};

export const NOMES_DOS_CANAIS: Record<Canal, string> = {
  paulistao: "YouTube Paulistão",
  cazetv: "CazéTV",
  record: "Record",
  "record-tv-aberta": "Record, TV aberta",
};

const Etiqueta = ({ cor, children }: { cor: string; children: ReactNode }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border border-borda bg-superficie px-2.5 py-1 font-dados text-[11px] font-bold uppercase leading-none tracking-wider ${cor}`}
  >
    {children}
  </span>
);

export const EtiquetaDeSituacao = ({ partida, agora }: { partida: Partida; agora: Date }) => {
  if (semInformacao(partida, agora)) return <Etiqueta cor="text-alerta">Sem placar ainda</Etiqueta>;

  if (partida.desatualizada) return <Etiqueta cor="text-alerta">Placar desatualizado</Etiqueta>;

  const { nome, cor } = SITUACOES[partida.situacao];
  return (
    <Etiqueta cor={cor}>
      {partida.situacao === "ao-vivo" && (
        <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-current" />
      )}
      {nome}
    </Etiqueta>
  );
};

export const EtiquetaDeCanal = ({ canal }: { canal: Canal }) => (
  <Etiqueta cor="text-tinta">{NOMES_DOS_CANAIS[canal]}</Etiqueta>
);
