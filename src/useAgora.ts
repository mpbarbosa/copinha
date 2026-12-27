import { useEffect, useState } from "react";

/** O instante atual, renovado a cada minuto e quando a aba volta a ser vista. */
export const useAgora = (): Date => {
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    const renovar = () => setAgora(new Date());
    const relogio = setInterval(renovar, 60_000);
    document.addEventListener("visibilitychange", renovar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", renovar);
    };
  }, []);

  return agora;
};
