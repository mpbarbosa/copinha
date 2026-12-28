import { iniciais } from "@/clube-core";
import type { Clube } from "@/src/types";

const TAMANHOS = {
  pequeno: "size-8 rounded-lg text-[11px]",
  medio: "size-12 rounded-2xl text-sm",
  grande: "size-14 rounded-2xl text-lg",
  placar: "h-24 w-32 rounded-2xl text-4xl tracking-wide shadow-lg",
};

interface Props {
  clube: Clube;
  tamanho?: keyof typeof TAMANHOS;
}

/** Iniciais no lugar do escudo. Decorativo: o nome do clube vai sempre ao lado. */
export const Escudo = ({ clube, tamanho = "pequeno" }: Props) => (
  <span
    aria-hidden="true"
    className={`inline-grid shrink-0 place-items-center border border-borda bg-trilho font-titulo leading-none text-tinta ${TAMANHOS[tamanho]}`}
  >
    {iniciais(clube.nome)}
  </span>
);
