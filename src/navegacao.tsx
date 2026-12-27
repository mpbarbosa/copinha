import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

import { formatarRota, resolverRota, type Rota } from "@/route-core";
import { ACERVO } from "@/src/data/acervo";

interface Navegacao {
  rota: Rota;
  irPara: (rota: Rota) => void;
}

const Contexto = createContext<Navegacao | null>(null);

const rotaAtual = (): Rota => resolverRota(window.location.pathname, ACERVO);

export const ProvedorDeNavegacao = ({ children }: { children: ReactNode }) => {
  const [rota, setRota] = useState(rotaAtual);

  useEffect(() => {
    const aoVoltar = () => setRota(rotaAtual());
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, []);

  const irPara = useCallback((destino: Rota) => {
    const caminho = formatarRota(destino);
    if (caminho !== window.location.pathname) window.history.pushState(null, "", caminho);
    setRota(rotaAtual());
    window.scrollTo(0, 0);
    // Leitores de tela e teclado seguem do conteúdo novo, não do menu.
    document.getElementById("conteudo")?.focus({ preventScroll: true });
  }, []);

  return <Contexto value={{ rota, irPara }}>{children}</Contexto>;
};

export const useNavegacao = (): Navegacao => {
  const navegacao = useContext(Contexto);
  if (!navegacao) throw new Error("useNavegacao fora de ProvedorDeNavegacao");
  return navegacao;
};

/** Cliques com Ctrl, Cmd, Shift ou outro botão pertencem ao navegador. */
const cliqueSimples = (evento: MouseEvent): boolean =>
  evento.button === 0 && !evento.metaKey && !evento.ctrlKey && !evento.shiftKey && !evento.altKey;

interface PropsDoLink extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> {
  para: Rota;
}

/** Link interno: um `<a href>` de verdade, sem recarregar a página. */
export const Link = ({ para, ...resto }: PropsDoLink) => {
  const { irPara } = useNavegacao();
  return (
    <a
      {...resto}
      href={formatarRota(para)}
      onClick={(evento) => {
        if (!cliqueSimples(evento)) return;
        evento.preventDefault();
        irPara(para);
      }}
    />
  );
};
