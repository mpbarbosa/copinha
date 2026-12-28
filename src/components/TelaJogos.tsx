import { useRef, useState } from "react";

import {
  diaDaSemana,
  diaDe,
  diaPadrao,
  diaPorExtenso,
  diasComJogos,
  filtrarJogos,
  jogosDoDia,
  SEM_FILTROS,
  type Filtros,
} from "@/agenda-core";
import { diasDaFase } from "@/chave-core";
import { diaCurto, NOMES_DAS_FASES } from "@/pagina-core";
import { PRIMEIRO_DIA } from "@/route-core";
import { CampoDeBusca, CampoDeEscolha } from "@/src/components/Campos";
import { Cartao } from "@/src/components/Cartao";
import { NOMES_DOS_CANAIS } from "@/src/components/Etiquetas";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK, Secao } from "@/src/components/Secao";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";
import type { Canal, Fase } from "@/src/types";
import { useAgora } from "@/src/useAgora";
import { useAtivoAVista } from "@/src/useAtivoAVista";

const CIDADES = [...new Set(ACERVO.sedes.map((sede) => sede.cidade))].sort((a, b) =>
  a.localeCompare(b, "pt-BR"),
);
const CANAIS = Object.keys(NOMES_DOS_CANAIS) as Canal[];

const contagem = (total: number): string => (total === 1 ? "1 jogo" : `${total} jogos`);

const FaixaDeDias = ({ escolhido, hoje }: { escolhido: string; hoje: string }) => {
  const faixa = useRef<HTMLElement>(null);
  useAtivoAVista(faixa, escolhido);
  // Um dia sem jogos, aberto pelo endereço, também aparece na faixa.
  const dias = [...new Set([...diasComJogos(usePartidas()), escolhido])].sort();

  return (
    <nav ref={faixa} aria-label="Dias" className="sem-barra relative -mx-4 overflow-x-auto px-4">
      <ul className="flex w-max gap-2 py-1">
        {dias.map((dia) => (
          <li key={dia}>
            <Link
              para={{ secao: "jogos", dia }}
              aria-current={dia === escolhido ? "page" : undefined}
              className="flex min-h-14 min-w-16 flex-col items-center justify-center rounded-lg border border-borda bg-superficie px-3 transition-colors hover:border-tinta-suave aria-[current]:border-destaque aria-[current]:bg-destaque aria-[current]:text-sobre-destaque"
            >
              <span className="font-dados text-xs">{dia === hoje ? "hoje" : diaDaSemana(dia)}</span>
              <span className="font-titulo text-lg leading-tight">{diaCurto(dia)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export const TelaJogos = ({ dia: pedido, titulo }: { dia: string | null; titulo: string }) => {
  const agora = useAgora();
  const partidas = usePartidas();
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
  const dia = pedido ?? diaPadrao(partidas, agora) ?? PRIMEIRO_DIA;

  const doDia = jogosDoDia(partidas, dia);
  const faseDoDia = (Object.keys(NOMES_DAS_FASES) as Fase[]).find((fase) =>
    diasDaFase(fase).includes(dia),
  );
  const jogos = filtrarJogos(doDia, filtros, ACERVO);
  const mudar = (parte: Partial<Filtros>) => setFiltros((atuais) => ({ ...atuais, ...parte }));

  return (
    <Pagina titulo={titulo}>
      <FaixaDeDias escolhido={dia} hoje={diaDe(agora)} />

      <form
        role="search"
        aria-label="Filtrar jogos"
        onSubmit={(evento) => evento.preventDefault()}
        className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3"
      >
        <div className="col-span-2 md:col-span-1">
          <CampoDeBusca
            rotulo="Clube"
            valor={filtros.clube}
            aoMudar={(clube) => mudar({ clube })}
          />
        </div>
        <CampoDeEscolha
          rotulo="Cidade"
          valor={filtros.cidade}
          aoMudar={(cidade) => mudar({ cidade })}
        >
          <option value="">Todas</option>
          {CIDADES.map((cidade) => (
            <option key={cidade}>{cidade}</option>
          ))}
        </CampoDeEscolha>
        <CampoDeEscolha
          rotulo="Canal"
          valor={filtros.canal}
          aoMudar={(canal) => mudar({ canal: canal as Filtros["canal"] })}
        >
          <option value="">Todos</option>
          {CANAIS.map((canal) => (
            <option key={canal} value={canal}>
              {NOMES_DOS_CANAIS[canal]}
            </option>
          ))}
        </CampoDeEscolha>
      </form>

      <div className="mt-6">
        <Secao
          titulo={diaPorExtenso(dia)}
          acao={
            <p role="status" className="font-dados text-xs text-tinta-suave">
              {jogos.length === doDia.length
                ? contagem(doDia.length)
                : `${jogos.length} de ${contagem(doDia.length)}`}
            </p>
          }
        >
          {jogos.length > 0 ? (
            <ListaDeJogos partidas={jogos} agora={agora} />
          ) : (
            <Cartao>
              {doDia.length === 0 ? (
                <>
                  <p>Não há jogos publicados para este dia.</p>
                  {faseDoDia && (
                    <>
                      <p>A FPF reserva a data para: {NOMES_DAS_FASES[faseDoDia].toLowerCase()}.</p>
                      <Link para={{ secao: "mata-mata", vista: null }} className={CLASSE_DE_LINK}>
                        Ver a chave do mata-mata
                      </Link>
                    </>
                  )}
                </>
              ) : (
                <>
                  <p>Nenhum jogo deste dia combina com os filtros.</p>
                  <button
                    type="button"
                    onClick={() => setFiltros(SEM_FILTROS)}
                    className={CLASSE_DE_LINK}
                  >
                    Limpar filtros
                  </button>
                </>
              )}
            </Cartao>
          )}
        </Secao>
      </div>
    </Pagina>
  );
};
