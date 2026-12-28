import { jogosDoClube } from "@/agenda-core";
import { CaminhoAteAFinal } from "@/src/components/CaminhoAteAFinal";
import { Cartao } from "@/src/components/Cartao";
import { Escudo } from "@/src/components/Escudo";
import { ListaDeClubes } from "@/src/components/ListaDeClubes";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Clube } from "@/src/types";
import { useAgora } from "@/src/useAgora";
import { useMeuTime } from "@/src/useMeuTime";

export const TelaClube = ({ clube }: { clube: Clube }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const { meuTime, escolher } = useMeuTime();
  const ehMeuTime = meuTime?.id === clube.id;
  const grupo = ACERVO.grupos.find((item) => item.clubes.includes(clube.id))!;
  const adversarios = grupo.clubes
    .filter((id) => id !== clube.id)
    .map((id) => ACERVO.clubes.find((item) => item.id === id)!);

  return (
    <Pagina
      titulo={
        <span className="flex items-center gap-3">
          <Escudo clube={clube} tamanho="grande" />
          {clube.nome}
        </span>
      }
      descricao={`${clube.uf} · Grupo ${grupo.numero}`}
    >
      <button
        type="button"
        aria-pressed={ehMeuTime}
        onClick={() => escolher(ehMeuTime ? null : clube)}
        className="min-h-11 rounded-lg border border-destaque px-4 font-semibold text-destaque transition-colors aria-pressed:bg-destaque aria-pressed:text-sobre-destaque"
      >
        {ehMeuTime && <span aria-hidden="true">✓ </span>}
        Meu time
      </button>

      <Secao titulo="Jogos">
        <ListaDeJogos partidas={jogosDoClube(partidas, clube.id)} agora={agora} comDia />
      </Secao>
      <Secao titulo="Caminho até a final">
        <CaminhoAteAFinal clube={clube} grupo={grupo} agora={agora} />
      </Secao>
      <Secao
        titulo="Adversários no grupo"
        acao={
          <Link para={{ secao: "grupo", numero: grupo.numero }} className={CLASSE_DE_LINK}>
            Ver grupo {grupo.numero}
          </Link>
        }
      >
        <Cartao>
          <ListaDeClubes clubes={adversarios} />
        </Cartao>
      </Secao>
    </Pagina>
  );
};
