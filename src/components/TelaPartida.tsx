import { jogosDoGrupo } from "@/agenda-core";
import { proximaNaChave } from "@/chave-core";
import { nomeDaPartida } from "@/pagina-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { OndeAssistir, PlacarGrande } from "@/src/components/PlacarGrande";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Partida } from "@/src/types";
import { useAgora } from "@/src/useAgora";

export const TelaPartida = ({ partida }: { partida: Partida }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const { grupo } = partida;
  const doGrupo = grupo ? jogosDoGrupo(partidas, grupo) : [];

  const original = ACERVO.partidas.find(({ id }) => id === partida.id)!;
  const vagas = [original.mandante, original.visitante];
  const origens = partidas.filter(({ id }) =>
    vagas.some((vaga) => vaga.tipo === "vencedor" && vaga.partida === id),
  );
  const gruposDeOrigem = vagas.flatMap((vaga) => (vaga.tipo === "grupo" ? [vaga.grupo] : []));
  const proxima = partidas.find(({ id }) => id === proximaNaChave(partida.id));

  return (
    <div className="mx-auto mt-8 max-w-5xl px-4">
      {/* O placar já mostra os nomes; o título fica para leitores de tela. */}
      <h1 className="sr-only">{nomeDaPartida(partida, ACERVO)}</h1>

      {partida.desatualizada && (
        <div className="mb-3">
          <AvisoDePlacar partidas={[partida]} agora={agora} />
        </div>
      )}
      <PlacarGrande partida={partida} agora={agora} />
      <OndeAssistir partida={partida} />

      {doGrupo.length > 0 && (
        <div className="mt-8">
          <Secao titulo={`Outros jogos do grupo ${grupo}`}>
            <ListaDeJogos
              partidas={doGrupo.filter((item) => item.id !== partida.id)}
              agora={agora}
              comDia
            />
          </Secao>
        </div>
      )}

      {!grupo && (
        <div className="mt-8">
          <Secao titulo="De onde vêm os clubes">
            {origens.length > 0 ? (
              <ListaDeJogos partidas={origens} agora={agora} comDia />
            ) : (
              <ul className="flex flex-wrap gap-x-6">
                {gruposDeOrigem.map((numero) => (
                  <li key={numero}>
                    <Link para={{ secao: "grupo", numero }} className={CLASSE_DE_LINK}>
                      Classificação do grupo {numero}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Secao>
          {proxima && (
            <Secao titulo="Quem vencer joga">
              <ListaDeJogos partidas={[proxima]} agora={agora} comDia />
            </Secao>
          )}
        </div>
      )}
    </div>
  );
};
