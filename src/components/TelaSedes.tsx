import { useState } from "react";

import { noRecorte, RECORTES } from "@/mapa-core";
import { Cartao } from "@/src/components/Cartao";
import { MapaDeSedes } from "@/src/components/MapaDeSedes";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import type { Sede } from "@/src/types";
import { useMeuTime } from "@/src/useMeuTime";

const SEDES = ACERVO.grupos.map(({ numero, sede, clubes }) => ({
  numero,
  clubes,
  sede: ACERVO.sedes.find(({ id }) => id === sede)!,
}));
const DA_CAPITAL = SEDES.filter(({ sede }) => noRecorte(sede, RECORTES.capital));
const DO_INTERIOR = SEDES.filter((item) => !DA_CAPITAL.includes(item));

const nomeCompleto = ({ nome, cidade }: Sede): string =>
  nome === cidade ? cidade : `${nome} (${cidade})`;

export const TelaSedes = () => {
  const { meuTime } = useMeuTime();
  const [tocada, setTocada] = useState<Sede | null>(null);
  const doMeuTime = SEDES.find(({ clubes }) => meuTime && clubes.includes(meuTime.id));
  const escolhida = SEDES.find(({ sede }) => sede === tocada) ?? doMeuTime ?? SEDES[0]!;

  const lista = (itens: typeof SEDES) => (
    <ul className="grid gap-2">
      {itens.map(({ numero, sede }) => (
        <li key={sede.id}>
          <Link
            para={{ secao: "sede", id: sede.id }}
            onFocus={() => setTocada(sede)}
            onMouseEnter={() => setTocada(sede)}
            className={`flex min-h-14 items-center gap-3 rounded-xl border bg-superficie px-3 py-2 transition-colors hover:border-destaque ${
              sede === escolhida.sede ? "border-destaque" : "border-borda"
            }`}
          >
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-semibold">{nomeCompleto(sede)}</span>
              <span className="block text-sm text-tinta-suave">{sede.estadio}</span>
            </span>
            <span className="shrink-0 font-dados text-xs text-tinta-suave">Grupo {numero}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  const mapa = (recorte: "estado" | "capital", itens: typeof SEDES) => (
    <MapaDeSedes
      recorte={recorte}
      sedes={itens.map(({ sede }) => sede)}
      escolhida={escolhida.sede}
      aoEscolher={setTocada}
    />
  );

  return (
    <Pagina titulo="Sedes" descricao="Os 32 locais da fase de grupos">
      <Cartao>
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <figure>
            {mapa("estado", SEDES)}
            <figcaption className="mt-2 text-sm text-tinta-suave">
              Estado de São Paulo. O tracejado é a área ampliada.
            </figcaption>
          </figure>
          <figure>
            {mapa("capital", DA_CAPITAL)}
            <figcaption className="mt-2 text-sm text-tinta-suave">
              Grande São Paulo, com a capital em destaque.
            </figcaption>
          </figure>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-borda pt-3">
          <p role="status">
            <strong>{nomeCompleto(escolhida.sede)}</strong>
            <span className="block text-sm text-tinta-suave">
              {escolhida.sede.estadio}
              {escolhida.sede.posicao.aproximada && ", posição aproximada"}
            </span>
          </p>
          <Link para={{ secao: "sede", id: escolhida.sede.id }} className={CLASSE_DE_LINK}>
            Jogos do grupo {escolhida.numero}
          </Link>
        </div>
      </Cartao>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 text-sm text-tinta-suave">
        Contornos: IBGE
        <a
          href="https://www.openstreetmap.org/copyright"
          className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-destaque"
        >
          Posições: © colaboradores do OpenStreetMap
        </a>
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <Secao titulo="Interior">{lista(DO_INTERIOR)}</Secao>
        <div>
          <Secao titulo="Grande São Paulo">{lista(DA_CAPITAL)}</Secao>
        </div>
      </div>
    </Pagina>
  );
};
