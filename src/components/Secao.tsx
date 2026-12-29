import { useId, type ReactNode } from "react";

interface Props {
  titulo: ReactNode;
  acao?: ReactNode;
  children: ReactNode;
}

/** Bloco com subtítulo e, à direita, um link opcional. */
export const Secao = ({ titulo, acao, children }: Props) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="not-first:mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="font-titulo text-lg uppercase tracking-wide">
          {titulo}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
};

export const CLASSE_DE_LINK =
  "inline-flex min-h-11 items-center font-semibold text-destaque underline underline-offset-4";
