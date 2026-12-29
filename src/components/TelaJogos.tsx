import { useRef, useState } from "react";

import {
  diaDaSemana,
  diaDe,
  diaPadrao,
  diaPorExtenso,
  diasComJogos,
  etapaDe,
  filtrarJogos,
  jogosDoDia,
  SEM_FILTROS,
  type Etapa,
  type Filtros,
} from "@/agenda-core";
import { diasDaFase } from "@/chave-core";
import { diaCurto, NOMES_DAS_FASES } from "@/pagina-core";
import { PRIMEIRO_DIA } from "@/route-core";
import { CampoDeBusca, CampoDeEscolha } from "@/src/components/Campos";
import { NOMES_DOS_CANAIS } from "@/src/components/Etiquetas";
import { ListaDeJogos } from "@/src/components/ListaDeJogos";
import { Titulo } from "@/src/components/Pagina";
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

const ETAPAS: { etapa: Etapa; nome: string }[] = [
  { etapa: "agendados", nome: "Agendados" },
  { etapa: "ao-vivo", nome: "Ao vivo" },
  { etapa: "encerrados", nome: "Encerrados" },
];

const contagem = (total: number): string => (total === 1 ? "1 jogo" : `${total} jogos`);

const FaixaDeDias = ({ escolhido, hoje }: { escolhido: string; hoje: string }) => {
  const faixa = useRef<HTMLElement>(null);
  useAtivoAVista(faixa, escolhido);
  // Um dia sem jogos, aberto pelo endereço, também aparece na faixa.
  const dias = [...new Set([...diasComJogos(usePartidas()), escolhido])].sort();

  return (
    <nav ref={faixa} aria-label="Dias" className="sem-barra relative -mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6">
      <ul className="flex w-max gap-2 py-1">
        {dias.map((dia) => (
          <li key={dia}>
            <Link
              para={{ secao: "jogos", dia }}
              aria-current={dia === escolhido ? "page" : undefined}
              className="flex min-h-14 min-w-16 flex-col items-center justify-center rounded-2xl border border-borda bg-superficie px-3 transition-colors hover:border-tinta-suave aria-[current]:border-tinta-selecionada aria-[current]:bg-tinta-selecionada aria-[current]:text-superficie"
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
  const [etapa, setEtapa] = useState<Etapa | null>(null);
  const dia = pedido ?? diaPadrao(partidas, agora) ?? PRIMEIRO_DIA;

  const doDia = jogosDoDia(partidas, dia);
  const faseDoDia = (Object.keys(NOMES_DAS_FASES) as Fase[]).find((fase) =>
    diasDaFase(fase).includes(dia),
  );
  const fase = doDia[0]?.fase ?? faseDoDia;
  const filtrados = filtrarJogos(doDia, filtros, ACERVO);
  const jogos = etapa ? filtrados.filter((partida) => etapaDe(partida) === etapa) : filtrados;
  const mudar = (parte: Partial<Filtros>) => setFiltros((atuais) => ({ ...atuais, ...parte }));

  return (
    <div className="mx-auto mt-8 max-w-5xl px-4">
      <div className="rounded-3xl border border-borda bg-superficie p-4 shadow-sm md:p-6">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <Titulo>{titulo}</Titulo>
          <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
            {ETAPAS.map((opcao) => (
              <button
                key={opcao.etapa}
                type="button"
                aria-pressed={etapa === opcao.etapa}
                onClick={() => setEtapa(etapa === opcao.etapa ? null : opcao.etapa)}
                className="min-h-11 cursor-pointer rounded-full border border-borda bg-superficie px-3.5 py-2 text-left transition-colors hover:border-tinta-suave aria-pressed:border-tinta-selecionada aria-pressed:bg-tinta-selecionada aria-pressed:text-superficie"
              >
                <span className="block font-titulo text-sm uppercase leading-tight tracking-wide">
                  {opcao.nome}
                </span>
                <span className="block font-dados text-[10px] uppercase tracking-widest">
                  {contagem(filtrados.filter((partida) => etapaDe(partida) === opcao.etapa).length)}
                </span>
              </button>
            ))}
          </div>
        </div>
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
          {fase && (
            <p className="-mb-4 flex items-center gap-3">
              <span className="rounded-lg bg-destaque px-3.5 py-2 font-titulo text-lg uppercase leading-none tracking-wide text-sobre-destaque sm:text-xl">
                {NOMES_DAS_FASES[fase]}
              </span>
              <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-destaque/30" />
            </p>
          )}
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
              <ListaDeJogos partidas={jogos} agora={agora} emPainel />
            ) : (
              <div className="rounded-2xl border border-dashed border-borda bg-trilho/50 px-4 py-10 text-center">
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
                      onClick={() => {
                        setFiltros(SEM_FILTROS);
                        setEtapa(null);
                      }}
                      className={CLASSE_DE_LINK}
                    >
                      Limpar filtros
                    </button>
                  </>
                )}
              </div>
            )}
          </Secao>
        </div>
      </div>
    </div>
  );
};
