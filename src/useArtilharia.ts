import { useEffect, useState } from "react";

import type { RespostaDaArtilharia } from "@/src/types";

const INTERVALO = 5 * 60_000;

export type EstadoDaArtilharia = RespostaDaArtilharia | "buscando" | "falhou";

/** A artilharia muda poucas vezes por dia: só é buscada por quem abre uma tela que a mostra. */
export const useArtilharia = (): EstadoDaArtilharia => {
  const [estado, setEstado] = useState<EstadoDaArtilharia>("buscando");

  useEffect(() => {
    const cancelar = new AbortController();
    const buscar = async () => {
      if (document.hidden) return;
      try {
        const resposta = await fetch("/api/artilharia", { signal: cancelar.signal });
        if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
        setEstado((await resposta.json()) as RespostaDaArtilharia);
      } catch {
        // Vale a última lista; só a primeira falha aparece na tela.
        if (!cancelar.signal.aborted)
          setEstado((atual) => (typeof atual === "string" ? "falhou" : atual));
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

  return estado;
};
