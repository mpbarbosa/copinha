import { useState } from "react";

import { clubeCorresponde, textoCorresponde } from "@/clube-core";
import { CampoDeBusca } from "@/src/components/Campos";
import { Cartao } from "@/src/components/Cartao";
import { ListaDeClubes } from "@/src/components/ListaDeClubes";
import { Pagina } from "@/src/components/Pagina";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { useMeuTime } from "@/src/useMeuTime";

const GRUPOS = ACERVO.grupos.map((grupo) => ({
  ...grupo,
  sede: ACERVO.sedes.find((sede) => sede.id === grupo.sede)!,
  clubes: grupo.clubes.map((id) => ACERVO.clubes.find((clube) => clube.id === id)!),
}));

export const TelaGrupos = () => {
  const [busca, setBusca] = useState("");
  const { meuTime } = useMeuTime();

  const doMeuTime = GRUPOS.find((grupo) => grupo.clubes.some((clube) => clube.id === meuTime?.id));
  const emOrdem = doMeuTime
    ? [doMeuTime, ...GRUPOS.filter((grupo) => grupo !== doMeuTime)]
    : GRUPOS;
  const visiveis = emOrdem.filter(
    ({ numero, sede, clubes }) =>
      textoCorresponde(`Grupo ${numero} ${sede.cidade} ${sede.nome}`, busca) ||
      clubes.some((clube) => clubeCorresponde(clube, busca)),
  );

  return (
    <Pagina titulo="Grupos" descricao="Os dois primeiros de cada grupo avançam">
      <div className="max-w-md">
        <CampoDeBusca rotulo="Buscar por clube, cidade ou grupo" valor={busca} aoMudar={setBusca} />
      </div>
      <p role="status" className="mt-3 font-dados text-xs text-tinta-suave">
        {visiveis.length === 1 ? "1 grupo" : `${visiveis.length} grupos`}
      </p>

      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visiveis.map((grupo) => (
          <li key={grupo.numero}>
            <Cartao>
              <h2 className="font-titulo text-xl uppercase tracking-wide">
                <Link
                  para={{ secao: "grupo", numero: grupo.numero }}
                  className="flex min-h-11 items-center justify-between gap-2 hover:text-destaque"
                >
                  Grupo {grupo.numero}
                  <span aria-hidden="true">›</span>
                </Link>
              </h2>
              <p className="mb-2 text-sm text-tinta-suave">
                {grupo === doMeuTime && <strong className="text-tinta">Meu time · </strong>}
                {grupo.sede.cidade}
                {grupo.sede.nome !== grupo.sede.cidade && ` (${grupo.sede.nome})`}
              </p>
              <div className="-mx-2">
                <ListaDeClubes clubes={grupo.clubes} />
              </div>
            </Cartao>
          </li>
        ))}
      </ul>
    </Pagina>
  );
};
