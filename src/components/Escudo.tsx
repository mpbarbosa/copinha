import { iniciais } from "@/clube-core";
import type { Clube } from "@/src/types";

/** Iniciais no lugar do escudo. Decorativo: o nome do clube vai sempre ao lado. */
export const Escudo = ({ clube, grande = false }: { clube: Clube; grande?: boolean }) => (
  <span
    aria-hidden="true"
    className={`inline-grid shrink-0 place-items-center rounded-full border border-borda bg-trilho font-titulo leading-none text-tinta ${
      grande ? "size-14 text-lg" : "size-8 text-[11px]"
    }`}
  >
    {iniciais(clube.nome)}
  </span>
);
