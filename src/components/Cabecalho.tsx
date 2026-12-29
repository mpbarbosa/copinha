import { useRef } from "react";

import { NOME_DO_SITE } from "@/pagina-core";
import { abaDaRota, type Rota } from "@/route-core";
import { BotaoDeTema } from "@/src/components/BotaoDeTema";
import { Link, useNavegacao } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import { useAtivoAVista } from "@/src/useAtivoAVista";

const ABAS: { rota: Rota; nome: string }[] = [
  { rota: { secao: "inicio" }, nome: "Início" },
  { rota: { secao: "ao-vivo" }, nome: "Ao vivo" },
  { rota: { secao: "jogos", dia: null }, nome: "Jogos" },
  { rota: { secao: "grupos" }, nome: "Grupos" },
  { rota: { secao: "mata-mata", vista: null }, nome: "Mata-mata" },
  { rota: { secao: "clubes" }, nome: "Clubes" },
  { rota: { secao: "sedes" }, nome: "Sedes" },
];

export const Cabecalho = () => {
  const { rota } = useNavegacao();
  const abaAtiva = abaDaRota(rota);
  const temJogoAoVivo = usePartidas().some(
    ({ situacao, desatualizada }) => situacao === "ao-vivo" && !desatualizada,
  );
  const trilho = useRef<HTMLDivElement>(null);

  useAtivoAVista(trilho, abaAtiva);

  const [nome, ano] = NOME_DO_SITE.split(/ (?=\d+$)/);

  return (
    <header className="sticky top-0 z-50 border-b border-borda bg-superficie">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-center justify-between gap-4 py-3">
          <Link
            para={{ secao: "inicio" }}
            className="flex min-h-11 items-center font-titulo text-lg uppercase tracking-wider"
          >
            {nome}
            {ano && <span className="ml-1.5 text-destaque">{ano}</span>}
          </Link>
          <BotaoDeTema />
        </div>
        <div ref={trilho} className="sem-barra relative -mx-1 overflow-x-auto px-1 pb-2">
          <nav
            aria-label="Principal"
            className="flex w-max min-w-full gap-1 rounded-lg border border-borda bg-trilho p-1"
          >
            {ABAS.map(({ rota: destino, nome: rotulo }) => (
              <Link
                key={destino.secao}
                para={destino}
                aria-current={
                  abaAtiva !== destino.secao
                    ? undefined
                    : rota.secao === destino.secao
                      ? "page"
                      : "true"
                }
                className="flex min-h-11 items-center gap-2 rounded-md px-3.5 font-titulo text-sm uppercase tracking-wide text-tinta transition-colors hover:bg-selecionado aria-[current]:bg-selecionado aria-[current]:text-tinta-selecionada aria-[current]:shadow-sm"
              >
                {destino.secao === "ao-vivo" && temJogoAoVivo && (
                  <span aria-hidden="true" className="relative flex size-2.5">
                    <span className="absolute size-full animate-ping rounded-full bg-destaque opacity-75" />
                    <span className="size-full rounded-full bg-destaque" />
                  </span>
                )}
                {rotulo}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
};
