import { jogosDaSede } from "@/agenda-core";
import { Cartao } from "@/src/components/Cartao";
import { ListaDeClubes } from "@/src/components/ListaDeClubes";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Sede } from "@/src/types";
import { useAgora } from "@/src/useAgora";

export const TelaSede = ({ sede }: { sede: Sede }) => {
  const agora = useAgora();
  const jogos = jogosDaSede(usePartidas(), sede.id);
  const grupo = ACERVO.grupos.find((item) => item.sede === sede.id)!;
  const clubes = grupo.clubes.map((id) => ACERVO.clubes.find((clube) => clube.id === id)!);
  const { latitude, longitude, aproximada } = sede.posicao;

  return (
    <Pagina titulo={sede.nome} descricao={`${sede.estadio}, ${sede.cidade}`}>
      <div className="mb-6 flex flex-wrap gap-x-6">
        <Link para={{ secao: "sedes" }} className={CLASSE_DE_LINK}>
          Mapa das sedes
        </Link>
        {!aproximada && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
            target="_blank"
            rel="noreferrer"
            className={CLASSE_DE_LINK}
          >
            Ver no OpenStreetMap
          </a>
        )}
      </div>
      <Secao titulo="Jogos">
        <ListaDeJogos partidas={jogos} agora={agora} comDia />
      </Secao>
      <Secao
        titulo={`Grupo ${grupo.numero}`}
        acao={
          <Link para={{ secao: "grupo", numero: grupo.numero }} className={CLASSE_DE_LINK}>
            Classificação
          </Link>
        }
      >
        <Cartao>
          <ListaDeClubes clubes={clubes} />
        </Cartao>
      </Secao>
    </Pagina>
  );
};
