import type { ReactNode } from "react";

/** Superfície padrão. Margem e posição são de quem usa. */
export const Cartao = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-borda bg-superficie p-4 shadow-sm">{children}</div>
);
