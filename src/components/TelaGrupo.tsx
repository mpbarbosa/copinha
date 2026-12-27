import { jogosDoGrupo } from "@/agenda-core";
import { Cartao } from "@/src/components/Cartao";
import { ListaDeClubes } from "@/src/components/ListaDeClubes";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Grupo } from "@/src/types";
import { useAgora } from "@/src/useAgora";

export const TelaGrupo = ({ grupo }: { grupo: Grupo }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const sede = ACERVO.sedes.find((item) => item.id === grupo.sede);

  return (
    <Pagina
      titulo={`Grupo ${grupo.numero}`}
      descricao={sede && `${sede.estadio}, ${sede.cidade}`}
    >
      <Secao
        titulo="Clubes"
        acao={
          <Link para={{ secao: "grupos" }} className={CLASSE_DE_LINK}>
            Todos os grupos
          </Link>
        }
      >
        <Cartao>
          <ListaDeClubes
            clubes={grupo.clubes.map((id) => ACERVO.clubes.find((clube) => clube.id === id)!)}
          />
        </Cartao>
      </Secao>
      <Secao titulo="Jogos">
        <ListaDeJogos partidas={jogosDoGrupo(partidas, grupo.numero)} agora={agora} comDia />
      </Secao>
    </Pagina>
  );
};
