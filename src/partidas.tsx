import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { ACERVO } from "@/src/data/acervo";
import type { Envelope, Partida } from "@/src/types";

const INTERVALO = 30_000;

/** Começa pela tabela embutida: a agenda aparece mesmo com o servidor fora do ar. */
const Contexto = createContext<Partida[]>(ACERVO.partidas);

export const ProvedorDePartidas = ({ children }: { children: ReactNode }) => {
  const [partidas, setPartidas] = useState(ACERVO.partidas);

  useEffect(() => {
    const cancelar = new AbortController();
    const buscar = async () => {
      if (document.hidden) return;
      try {
        const resposta = await fetch("/api/partidas", { signal: cancelar.signal });
        if (!resposta.ok) return;
        setPartidas(((await resposta.json()) as Envelope<Partida[]>).data);
      } catch {
        // Sem rede, valem os últimos dados; a próxima volta tenta de novo.
      }
    };
    void buscar();
    const relogio = setInterval(buscar, INTERVALO);
    document.addEventListener("visibilitychange", buscar);
    return () => {
      cancelar.abort();
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", buscar);
    };
  }, []);

  return <Contexto value={partidas}>{children}</Contexto>;
};

/** Os jogos com o último placar conhecido. */
export const usePartidas = (): Partida[] => useContext(Contexto);
