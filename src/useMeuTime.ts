import { useCallback, useState } from "react";

import { ACERVO } from "@/src/data/acervo";
import type { Clube } from "@/src/types";

const CHAVE = "copinha:meu-time";

const ler = (): Clube | null => {
  try {
    const id = localStorage.getItem(CHAVE);
    return ACERVO.clubes.find((clube) => clube.id === id) ?? null;
  } catch {
    return null;
  }
};

/** O clube que a pessoa acompanha. Fica só no aparelho dela. */
export const useMeuTime = () => {
  const [meuTime, setMeuTime] = useState(ler);

  const escolher = useCallback((clube: Clube | null) => {
    try {
      if (clube) localStorage.setItem(CHAVE, clube.id);
      else localStorage.removeItem(CHAVE);
    } catch {
      // Navegação privada pode recusar; a escolha vale até sair da tela.
    }
    setMeuTime(clube);
  }, []);

  return { meuTime, escolher };
};
