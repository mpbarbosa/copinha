import type { ReactNode } from "react";

interface Props {
  titulo: ReactNode;
  descricao?: ReactNode;
  children?: ReactNode;
}

/** Título, descrição e largura comuns a todas as telas. */
export const Pagina = ({ titulo, descricao, children }: Props) => (
  <div className="mx-auto mt-6 max-w-7xl px-4 md:mt-8">
    <h1 className="font-titulo text-3xl uppercase tracking-wide">{titulo}</h1>
    {descricao && (
      <div className="mt-2 font-dados text-xs uppercase tracking-wider text-tinta-suave">
        {descricao}
      </div>
    )}
    {children && <div className="mt-6">{children}</div>}
  </div>
);
