import { useState } from "react";

import { clubeCorresponde, porNome } from "@/clube-core";
import { CampoDeBusca } from "@/src/components/Campos";
import { LinkDeClube } from "@/src/components/ListaDeClubes";
import { Pagina } from "@/src/components/Pagina";
import { ACERVO } from "@/src/data/acervo";

const CLUBES = [...ACERVO.clubes].sort(porNome);

export const TelaClubes = () => {
  const [busca, setBusca] = useState("");
  const visiveis = CLUBES.filter((clube) => clubeCorresponde(clube, busca));

  return (
    <Pagina titulo="Clubes">
      <div className="max-w-md">
        <CampoDeBusca rotulo="Buscar por nome ou estado (UF)" valor={busca} aoMudar={setBusca} />
      </div>
      <p role="status" className="mt-3 font-dados text-xs text-tinta-suave">
        {visiveis.length === 1 ? "1 clube" : `${visiveis.length} clubes`}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visiveis.map((clube) => (
          <li key={clube.id} className="rounded-xl border border-borda bg-superficie p-1 shadow-sm">
            <LinkDeClube clube={clube} />
          </li>
        ))}
      </ul>
    </Pagina>
  );
};
