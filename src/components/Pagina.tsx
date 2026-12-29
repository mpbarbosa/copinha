import type { ReactNode } from "react";

const LARGURAS = {
  estreita: "max-w-5xl",
  normal: "max-w-7xl",
  larga: "max-w-7xl 2xl:max-w-[1600px]",
};

interface Props {
  titulo: ReactNode;
  descricao?: ReactNode;
  /** Estreita, para um jogo em destaque; larga, para grades de cartões em telas muito largas. */
  largura?: keyof typeof LARGURAS;
  children?: ReactNode;
}

export const Titulo = ({ children }: { children: ReactNode }) => (
  <h1 className="font-titulo text-2xl uppercase tracking-wider md:text-3xl">{children}</h1>
);

/** Título, descrição e largura comuns às telas. */
export const Pagina = ({ titulo, descricao, largura = "normal", children }: Props) => (
  <div className={`mx-auto mt-8 px-4 ${LARGURAS[largura]}`}>
    <Titulo>{titulo}</Titulo>
    {descricao && (
      <div className="mt-1 font-dados text-[11px] uppercase tracking-wider text-tinta-suave">
        {descricao}
      </div>
    )}
    {children && <div className="mt-6">{children}</div>}
  </div>
);
