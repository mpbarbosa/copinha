import { useState } from "react";

import { clubeDaVaga, diaDe, diaPorExtenso, momento } from "@/agenda-core";
import { iniciais } from "@/clube-core";
import { nomeDaPartida, nomeDaVaga } from "@/pagina-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { Cartao } from "@/src/components/Cartao";
import { FaixaDoCampeao } from "@/src/components/FaixaDoCampeao";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { OndeAssistir, PlacarGrande } from "@/src/components/PlacarGrande";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Partida, Vaga } from "@/src/types";
import { useAgora } from "@/src/useAgora";

const LIMITE = 6;

const sigla = (vaga: Vaga): string => {
  const clube = clubeDaVaga(vaga, ACERVO);
  if (clube) return iniciais(clube.nome);
  return vaga.tipo === "grupo" ? `${vaga.posicao}º G${vaga.grupo}` : nomeDaVaga(vaga, ACERVO);
};

interface PropsDoSeletor {
  listas: { nome: string; jogos: Partida[] }[];
  escolhido: string;
  aoEscolher: (id: string) => void;
}

/** Uma fileira por situação; o jogo tocado vai para o placar grande. */
const SeletorDeJogos = ({ listas, escolhido, aoEscolher }: PropsDoSeletor) => (
  <div role="group" aria-label="Jogo em destaque" className="mb-6 grid grid-cols-1 gap-2">
    {listas
      .filter(({ jogos }) => jogos.length > 0)
      .map(({ nome, jogos }) => (
        <div key={nome} className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3">
          <span className="shrink-0 font-dados text-xs font-bold uppercase tracking-wider md:w-32">
            {nome}:
          </span>
          <div className="sem-barra min-w-0 overflow-x-auto">
            <div className="flex w-max gap-1 rounded-lg border border-borda bg-trilho p-1">
              {jogos.map((partida) => (
                <button
                  key={partida.id}
                  type="button"
                  aria-pressed={partida.id === escolhido}
                  aria-label={nomeDaPartida(partida, ACERVO)}
                  title={nomeDaPartida(partida, ACERVO)}
                  onClick={() => aoEscolher(partida.id)}
                  className="min-h-11 cursor-pointer rounded-md px-3.5 font-titulo text-sm uppercase tracking-wide transition-colors hover:bg-selecionado aria-pressed:bg-selecionado aria-pressed:text-tinta-selecionada aria-pressed:shadow-sm"
                >
                  {sigla(partida.mandante)} x {sigla(partida.visitante)}
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}
  </div>
);

export const TelaAoVivo = () => {
  const agora = useAgora();
  const partidas = usePartidas();
  const { emAndamento, semPlacar, aSeguir, encerrados } = momento(partidas, agora);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const hoje = diaDe(agora);

  const verDia = (dia: string, total: number) =>
    total > LIMITE && (
      <Link para={{ secao: "jogos", dia }} className={CLASSE_DE_LINK}>
        Ver todos os jogos do dia
      </Link>
    );

  const listas = [
    { nome: "Em andamento", jogos: emAndamento },
    { nome: "A seguir", jogos: aSeguir?.jogos.slice(0, LIMITE) ?? [] },
    { nome: "Encerrados", jogos: encerrados.slice(0, LIMITE) },
  ];
  // A escolha da pessoa continua valendo quando o jogo muda de lista.
  const destaque =
    partidas.find(({ id }) => id === escolhido) ?? listas.flatMap(({ jogos }) => jogos)[0];

  return (
    <Pagina
      largura="estreita"
      titulo="Ao vivo"
      descricao="Atualiza sozinha a cada 30 segundos"
    >
      <FaixaDoCampeao />
      {destaque && (
        <div className="mb-8">
          <SeletorDeJogos listas={listas} escolhido={destaque.id} aoEscolher={setEscolhido} />
          <PlacarGrande partida={destaque} agora={agora} />
          <OndeAssistir partida={destaque} />
        </div>
      )}

      <Secao titulo="Em andamento">
        {emAndamento.length > 0 ? (
          <div className="grid gap-3">
            <AvisoDePlacar partidas={emAndamento} agora={agora} />
            <ListaDeJogos partidas={emAndamento} agora={agora} />
          </div>
        ) : (
          <Cartao>
            <p>Nenhum jogo ao vivo agora.</p>
          </Cartao>
        )}
      </Secao>

      {semPlacar.length > 0 && (
        <Secao titulo="Sem placar ainda">
          <p className="mb-3 text-tinta-suave">
            A hora destes jogos já passou, mas ainda não recebemos informação sobre eles.
          </p>
          <ListaDeJogos partidas={semPlacar} agora={agora} />
        </Secao>
      )}

      {aSeguir && (
        <Secao
          titulo={aSeguir.dia === hoje ? "A seguir" : `A seguir: ${diaPorExtenso(aSeguir.dia)}`}
          acao={verDia(aSeguir.dia, aSeguir.jogos.length)}
        >
          <ListaDeJogos partidas={aSeguir.jogos.slice(0, LIMITE)} agora={agora} />
        </Secao>
      )}

      {encerrados.length > 0 && (
        <Secao titulo="Encerrados hoje" acao={verDia(hoje, encerrados.length)}>
          <ListaDeJogos partidas={encerrados.slice(0, LIMITE)} agora={agora} />
        </Secao>
      )}
    </Pagina>
  );
};
