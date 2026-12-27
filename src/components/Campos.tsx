import type { ReactNode } from "react";

/* 16px no texto: abaixo disso o iPhone dá zoom ao tocar no campo. */
const CLASSE =
  "mt-1 block min-h-11 w-full rounded-lg border border-tinta-suave bg-superficie px-3 text-base text-tinta";

interface PropsDaBusca {
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
}

export const CampoDeBusca = ({ rotulo, valor, aoMudar }: PropsDaBusca) => (
  <label className="block text-sm font-semibold">
    {rotulo}
    <input
      type="search"
      autoComplete="off"
      value={valor}
      onChange={(evento) => aoMudar(evento.target.value)}
      className={CLASSE}
    />
  </label>
);

interface PropsDaEscolha extends PropsDaBusca {
  children: ReactNode;
}

export const CampoDeEscolha = ({ rotulo, valor, aoMudar, children }: PropsDaEscolha) => (
  <label className="block text-sm font-semibold">
    {rotulo}
    <select value={valor} onChange={(evento) => aoMudar(evento.target.value)} className={CLASSE}>
      {children}
    </select>
  </label>
);
