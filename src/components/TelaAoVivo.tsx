import { diaDe, diaPorExtenso, momento } from "@/agenda-core";
import { AvisoDePlacar } from "@/src/components/Avisos";
import { Cartao } from "@/src/components/Cartao";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import { useAgora } from "@/src/useAgora";

const LIMITE = 6;

export const TelaAoVivo = () => {
  const agora = useAgora();
  const { emAndamento, semPlacar, aSeguir, encerrados } = momento(usePartidas(), agora);
  const hoje = diaDe(agora);

  const verDia = (dia: string, total: number) =>
    total > LIMITE && (
      <Link para={{ secao: "jogos", dia }} className={CLASSE_DE_LINK}>
        Ver todos os jogos do dia
      </Link>
    );

  return (
    <Pagina titulo="Ao vivo" descricao="Atualiza sozinha a cada 30 segundos">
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
