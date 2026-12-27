import { useEffect, type RefObject } from "react";

/** Numa faixa que rola de lado, centraliza o item com `aria-current`. */
export const useAtivoAVista = (faixa: RefObject<HTMLElement | null>, ativo: string | null) => {
  useEffect(() => {
    const item = faixa.current?.querySelector<HTMLElement>("[aria-current]");
    if (!item || !faixa.current) return;
    faixa.current.scrollLeft =
      item.offsetLeft - (faixa.current.clientWidth - item.offsetWidth) / 2;
  }, [faixa, ativo]);
};
