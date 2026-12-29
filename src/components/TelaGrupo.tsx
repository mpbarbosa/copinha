import { jogosDoGrupo } from "@/agenda-core";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { TabelaDoGrupo } from "@/src/components/TabelaDoGrupo";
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
      descricao={
        sede && (
          <Link
            para={{ secao: "sede", id: sede.id }}
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-destaque"
          >
            {sede.estadio}, {sede.cidade}
          </Link>
        )
      }
    >
      <Secao
        titulo="Classificação"
        acao={
          <Link para={{ secao: "grupos" }} className={CLASSE_DE_LINK}>
            Todos os grupos
          </Link>
        }
      >
        <TabelaDoGrupo grupo={grupo} />
      </Secao>
      <Secao titulo="Jogos">
        <ListaDeJogos partidas={jogosDoGrupo(partidas, grupo.numero)} agora={agora} comDia />
      </Secao>
    </Pagina>
  );
};
