import { useCallback, useState } from "react";

import { CHAVE_DO_TEMA, temaOposto, type Tema } from "@/tema-core";

/** O valor inicial vem do script de index.html, que já decidiu e pintou. */
const temaPintado = (): Tema =>
  document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro";

export const useTema = () => {
  const [tema, setTema] = useState<Tema>(temaPintado);

  const alternar = useCallback(() => {
    const novo = temaOposto(temaPintado());
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem(CHAVE_DO_TEMA, novo);
    } catch {
      // Navegação privada pode recusar; a escolha vale até recarregar.
    }
    setTema(novo);
  }, []);

  return { tema, alternar };
};
