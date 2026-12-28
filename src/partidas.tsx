import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { marcarSemContato, type Contato } from "@/atualidade-core";
import { ACERVO } from "@/src/data/acervo";
import type { Envelope, Partida } from "@/src/types";

const INTERVALO = 30_000;
const LIMITE_DO_PEDIDO = 10_000;

interface Estado {
  partidas: Partida[];
  contato: Contato;
}

/** Começa pela tabela embutida: a agenda aparece mesmo com o servidor fora do ar. */
const INICIAL: Estado = {
  partidas: ACERVO.partidas,
  contato: { respondeu: null, falhou: null },
};

const Contexto = createContext<Estado>(INICIAL);

export const ProvedorDePartidas = ({ children }: { children: ReactNode }) => {
  const [estado, setEstado] = useState(INICIAL);

  useEffect(() => {
    let desmontado = false;
    let pedido: AbortController | undefined;

    const buscar = async () => {
      if (document.hidden) return;
      // Uma consulta por vez: a resposta de uma antiga não passa por cima da nova.
      pedido?.abort();
      const este = new AbortController();
      pedido = este;
      const limite = setTimeout(() => este.abort(), LIMITE_DO_PEDIDO);
      try {
        const resposta = await fetch("/api/partidas", { signal: este.signal });
        if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
        const { data } = (await resposta.json()) as Envelope<Partida[]>;
        if (desmontado || pedido !== este) return;
        setEstado({ partidas: data, contato: { respondeu: Date.now(), falhou: null } });
      } catch {
        if (desmontado || pedido !== este) return;
        // Valem os últimos dados; a próxima volta tenta de novo.
        setEstado(({ partidas, contato }) => ({
          partidas,
          contato: { ...contato, falhou: Date.now() },
        }));
      } finally {
        clearTimeout(limite);
      }
    };

    void buscar();
    const relogio = setInterval(buscar, INTERVALO);
    document.addEventListener("visibilitychange", buscar);
    return () => {
      desmontado = true;
      pedido?.abort();
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", buscar);
    };
  }, []);

  const valor = useMemo(
    () => ({ ...estado, partidas: marcarSemContato(estado.partidas, estado.contato) }),
    [estado],
  );
  return <Contexto value={valor}>{children}</Contexto>;
};

/** Os jogos com o último placar conhecido. */
export const usePartidas = (): Partida[] => useContext(Contexto).partidas;

/** Se o navegador está conseguindo falar com o site. */
export const useContato = (): Contato => useContext(Contexto).contato;
