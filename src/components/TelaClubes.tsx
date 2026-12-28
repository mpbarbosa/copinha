import { useState } from "react";

import { campanhaDoClube, type Campanha } from "@/campanha-core";
import type { Linha } from "@/classificacao-core";
import { clubeCorresponde } from "@/clube-core";
import { CampoDeBusca } from "@/src/components/Campos";
import { Cartao } from "@/src/components/Cartao";
import { Escudo } from "@/src/components/Escudo";
import { Pagina } from "@/src/components/Pagina";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Clube } from "@/src/types";
import { useClassificacoes } from "@/src/useClassificacoes";

const TONS: Record<Campanha["tom"], { cor: string; sinal: string }> = {
  segue: { cor: "bg-destaque/10 text-destaque", sinal: "✓" },
  eliminado: { cor: "bg-perigo/10 text-perigo", sinal: "✕" },
  campeao: { cor: "bg-alerta/10 text-alerta", sinal: "★" },
};

const plural = (total: number, nome: string): string => `${total} ${nome}${total === 1 ? "" : "s"}`;

const CartaoDeClube = ({ clube, linha }: { clube: Clube; linha: Linha }) => {
  const campanha = campanhaDoClube(clube.id, linha.situacao, usePartidas());
  return (
    <Link
      para={{ secao: "clube", id: clube.id }}
      className="flex items-center gap-3 rounded-2xl border border-borda bg-trilho/50 p-3 transition-colors hover:border-tinta-suave hover:bg-superficie"
    >
      <Escudo clube={clube} tamanho="medio" />
      <span className="min-w-0">
        <span className="block font-titulo text-sm uppercase leading-tight tracking-wide">
          {clube.nome}
        </span>{" "}
        <span className="block text-sm text-tinta-suave">
          {clube.uf} • {plural(linha.pontos, "ponto")} • {plural(linha.jogos, "jogo")}
        </span>
        {campanha && (
          <span
            className={`mt-1.5 inline-flex gap-1 rounded-full px-2.5 py-1 font-dados text-[10px] font-bold uppercase leading-tight tracking-wider ${TONS[campanha.tom].cor}`}
          >
            <span aria-hidden="true">{TONS[campanha.tom].sinal}</span>
            {campanha.texto}
          </span>
        )}
      </span>
    </Link>
  );
};

export const TelaClubes = () => {
  const [busca, setBusca] = useState("");
  const classificacoes = useClassificacoes();

  const grupos = ACERVO.grupos
    .map(({ numero }) => ({
      numero,
      itens: classificacoes
        .get(numero)!
        .map((linha) => ({
          linha,
          clube: ACERVO.clubes.find(({ id }) => id === linha.clube)!,
        }))
        .filter(({ clube }) => clubeCorresponde(clube, busca)),
    }))
    .filter(({ itens }) => itens.length > 0);
  const total = grupos.reduce((soma, { itens }) => soma + itens.length, 0);

  return (
    <Pagina largura="larga" titulo="Clubes" descricao="Todos os participantes, por grupo">
      <div className="max-w-md">
        <CampoDeBusca rotulo="Buscar por nome ou estado (UF)" valor={busca} aoMudar={setBusca} />
      </div>
      <p role="status" className="mt-3 font-dados text-xs text-tinta-suave">
        {plural(total, "clube")}
      </p>
      <ul className="mt-3 grid items-start gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
        {grupos.map(({ numero, itens }) => (
          <li key={numero}>
            <Cartao>
              <h2 className="font-titulo text-lg uppercase tracking-wide">Grupo {numero}</h2>
              <ul className="mt-3 grid gap-3">
                {itens.map(({ clube, linha }) => (
                  <li key={clube.id}>
                    <CartaoDeClube clube={clube} linha={linha} />
                  </li>
                ))}
              </ul>
            </Cartao>
          </li>
        ))}
      </ul>
    </Pagina>
  );
};
