/**
 * Os comandos de lançamento manual. Recebe o que a pessoa digitou e o estado atual;
 * devolve o novo estado e o texto a mostrar. Quem lê e grava o arquivo é `lancar.ts`.
 */

import { clubeDaVaga, diaDe, horaDe, jogosDoDia } from "@/agenda-core";
import { CHAVE, resolverChave } from "@/chave-core";
import { classificarGrupo } from "@/classificacao-core";
import { aplicarManual, lerManual } from "@/manual-core";
import { diaCurto, nomeDaVaga } from "@/pagina-core";
import { PRIMEIRO_DIA, ULTIMO_DIA, type Acervo } from "@/route-core";
import type { Canal, Lancamento, Manual, Partida, Situacao } from "@/src/types";
import { CANAIS, instanteDeBrasilia } from "@/tabela-core";

export const AJUDA = `Consultar (não altera nada):
  mostrar <dia>                       jogos do dia, com o código de cada um; ex.: 2027-01-02
  mostrar <jogo>                      um jogo; ex.: g08-1 ou mm-01
  mostrar <fase>                      jogos do mata-mata: fase2, fase3, oitavas, quartas, semi ou final
  grupo <número>                      classificação e o que falta para desempatar
  sedes                               os códigos das sedes

Lançar (o placar segue a ordem mostrada, mandante x visitante):
  ao-vivo <jogo> <placar>             ex.: ao-vivo g08-1 1x0
  encerrado <jogo> <placar>           ex.: encerrado g08-1 2x1
  encerrado <jogo> <placar> <pênaltis>    mata-mata empatado; ex.: encerrado mm-01 1x1 4x3
  wo <jogo> [placar]                  o placar só se a FPF o informar; sem ele, ninguém avança na chave
  adiado <jogo>                       apaga placar e cartões
  cartoes <jogo> <vermelhos> <amarelos>   ex.: cartoes g08-1 0x1 2x3
  horario <jogo> <dia> <hora>         de Brasília; ex.: horario g08-1 2027-01-04 15:00
  sede <jogo> <sede>                  ex.: sede g08-1 sorocaba
  canal <jogo> <canal> [canal]...     ex.: canal mm-01 cazetv; ou a-definir, para tirar o canal
                                      canais: ${CANAIS.join(", ")}
  sorteio <grupo> <clube> <clube>...  na ordem sorteada pela FPF

Desfazer:
  apagar <jogo>                       volta ao que o ESPN e a tabela da FPF informam
  apagar-sorteio <grupo>`;

/** O que continua valendo quando o jogo é adiado ou decidido por W.O. */
const soAgenda = ({ inicio, sede, canais }: Lancamento): Lancamento => ({
  ...(inicio && { inicio }),
  ...(sede && { sede }),
  ...(canais && { canais }),
});

/** Erro de quem digitou: a mensagem basta, sem pilha de chamadas. */
export class ErroDeLancamento extends Error {}

const falhar = (mensagem: string): never => {
  throw new ErroDeLancamento(mensagem);
};

const lerPar = (texto: string | undefined, nome: string): [number, number] => {
  const partes = /^(\d{1,2})x(\d{1,2})$/i.exec(texto ?? "");
  if (!partes) return falhar(`${nome}: use o formato 2x1.`);
  return [Number(partes[1]), Number(partes[2])];
};

const NOMES: Record<Situacao, string> = {
  agendado: "agendado",
  "ao-vivo": "ao vivo",
  encerrado: "encerrado",
  adiado: "adiado",
  wo: "W.O.",
};

const descrever = (partida: Partida, acervo: Acervo): string => {
  const { gols, penaltis, cartoes, inicio } = partida;
  const sede = acervo.sedes.find((item) => item.id === partida.sede);
  // Com o estado: há quatro clubes chamados América.
  const [mandante, visitante] = [partida.mandante, partida.visitante].map((vaga) => {
    const clube = clubeDaVaga(vaga, acervo);
    return clube ? `${clube.nome} (${clube.uf})` : nomeDaVaga(vaga, acervo);
  });
  return [
    partida.id,
    inicio ? `${diaCurto(diaDe(inicio))} ${horaDe(inicio)}` : "sem data",
    `${mandante} ${gols ? `${gols[0]} x ${gols[1]}` : "x"} ${visitante}`,
    ...(penaltis ? [`pênaltis ${penaltis.join(" x ")}`] : []),
    NOMES[partida.situacao],
    ...(cartoes
      ? [`vermelhos ${cartoes.vermelhos.join("x")}, amarelos ${cartoes.amarelos.join("x")}`]
      : []),
    `canal: ${partida.canais.join(", ") || "a definir"}`,
    ...(sede ? [sede.cidade === sede.nome ? sede.nome : `${sede.cidade} (${sede.nome})`] : []),
  ].join(" | ");
};

/** As partidas com os lançamentos e, no mata-mata, com os clubes que já têm vaga. */
const montar = (manual: Manual, { partidas, grupos }: Acervo): Partida[] =>
  resolverChave(aplicarManual(partidas, manual), grupos, manual.sorteios).partidas;

const descreverGrupo = (numero: string, manual: Manual, acervo: Acervo): string => {
  const grupo =
    acervo.grupos.find((item) => String(item.numero) === numero) ??
    falhar(`Grupo inexistente: ${numero}.`);
  const linhas = classificarGrupo(
    grupo,
    aplicarManual(acervo.partidas, manual),
    manual.sorteios[numero],
  );
  return [
    `Grupo ${numero}`,
    ...linhas.map((linha) =>
      [
        `${linha.posicao}º ${linha.clube}`,
        `${linha.pontos} pts, ${linha.jogos} j, ${linha.vitorias} v, saldo ${linha.saldo}, ${linha.golsPro} gols`,
        linha.situacao.replace("-", " "),
        ...(linha.pendencia
          ? [`falta informar: ${linha.pendencia === "cartoes" ? "cartões" : "sorteio"}`]
          : []),
      ].join(" | "),
    ),
  ].join("\n");
};

export interface Resultado {
  texto: string;
  /** Ausente quando o comando só consulta. */
  manual?: Manual;
}

export const executar = (
  [comando = "", alvo = "", ...resto]: string[],
  manual: Manual,
  acervo: Acervo,
  agora: Date,
): Resultado => {
  const partidas = montar(manual, acervo);

  const gravar = (novo: Omit<Manual, "atualizadoEm">, texto: (lido: Manual) => string) => {
    // A mesma validação do site: o que ele recusaria não chega ao arquivo.
    const { manual: lido, problemas } = lerManual(
      { ...novo, atualizadoEm: agora.toISOString() },
      acervo,
    );
    if (problemas.length > 0) falhar(`Nada foi gravado. ${problemas.join("; ")}.`);
    return { manual: lido, texto: texto(lido) };
  };

  const acharPartida = (): Partida =>
    partidas.find((partida) => partida.id === alvo) ??
    falhar(`Jogo inexistente: "${alvo}". Veja os códigos com: mostrar <dia>`);

  /** Placar num jogo da chave ainda sem os dois clubes é código trocado. */
  const exigirClubes = ({ mandante, visitante }: Partida) => {
    if (mandante.tipo !== "clube" || visitante.tipo !== "clube")
      falhar(`${alvo} ainda não tem os dois clubes definidos. Confira o código.`);
  };

  const semSobras = (maximo: number) => {
    if (resto.length > maximo) falhar(`Sobrou texto no comando: ${resto.slice(maximo).join(" ")}`);
  };

  const lancar = (mudar: (atual: Lancamento) => Lancamento): Resultado => {
    const antes = acharPartida();
    const lancamento = mudar(manual.partidas[alvo] ?? {});
    return gravar(
      { ...manual, partidas: { ...manual.partidas, [alvo]: lancamento } },
      (lido) => {
        const depois = montar(lido, acervo).find(({ id }) => id === alvo)!;
        return `antes:  ${descrever(antes, acervo)}\nagora:  ${descrever(depois, acervo)}`;
      },
    );
  };

  switch (comando) {
    case "mostrar": {
      semSobras(0);
      if (CHAVE.some(({ fase }) => fase === alvo))
        return {
          texto: partidas
            .filter(({ fase }) => fase === alvo)
            .map((partida) => descrever(partida, acervo))
            .join("\n"),
        };
      if (!/^\d{4}-/.test(alvo)) return { texto: descrever(acharPartida(), acervo) };
      const jogos = jogosDoDia(partidas, alvo);
      return {
        texto: jogos.length
          ? jogos.map((partida) => descrever(partida, acervo)).join("\n")
          : `Nenhum jogo em ${alvo}.`,
      };
    }
    case "grupo":
      semSobras(0);
      return { texto: descreverGrupo(alvo, manual, acervo) };
    case "sedes":
      return { texto: acervo.sedes.map(({ id, estadio }) => `${id} | ${estadio}`).join("\n") };
    case "ao-vivo":
    case "encerrado": {
      semSobras(2);
      const partida = acharPartida();
      exigirClubes(partida);
      const { inicio } = partida;
      // Pega o código trocado: placar de um jogo que ainda nem começou.
      if (inicio && Date.parse(inicio) > agora.getTime())
        falhar(
          `${alvo} só começa em ${diaCurto(diaDe(inicio))}, às ${horaDe(inicio)}. ` +
            "Confira o código; se o jogo foi antecipado, lance o horário antes.",
        );
      const gols = lerPar(resto[0], "Placar");
      const penaltis = resto[1] === undefined ? undefined : lerPar(resto[1], "Pênaltis");
      return lancar(({ penaltis: _anteriores, ...atual }) => ({
        ...atual,
        situacao: comando,
        gols,
        ...(penaltis && { penaltis }),
      }));
    }
    case "wo": {
      semSobras(1);
      exigirClubes(acharPartida());
      const gols = resto[0] === undefined ? undefined : lerPar(resto[0], "Placar");
      return lancar((atual) => ({
        ...soAgenda(atual),
        situacao: "wo",
        ...(gols && { gols }),
      }));
    }
    case "adiado":
      semSobras(0);
      return lancar((atual) => ({
        ...soAgenda(atual),
        situacao: "adiado",
      }));
    case "cartoes": {
      semSobras(2);
      const cartoes = {
        vermelhos: lerPar(resto[0], "Vermelhos"),
        amarelos: lerPar(resto[1], "Amarelos"),
      };
      if (!acharPartida().gols) falhar(`${alvo} está sem placar. Lance o placar antes dos cartões.`);
      return lancar((atual) => ({ ...atual, cartoes }));
    }
    case "horario": {
      semSobras(2);
      const [dia = "", hora = ""] = resto;
      if (!/^\d{4}-\d\d-\d\d$/.test(dia) || dia < PRIMEIRO_DIA || dia > ULTIMO_DIA)
        falhar(`Dia fora do torneio: use de ${PRIMEIRO_DIA} a ${ULTIMO_DIA}.`);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) falhar("Hora: use o formato 15:00.");
      return lancar(({ situacao, ...atual }) => ({
        ...atual,
        // Remarcado, o jogo adiado volta a ser um jogo agendado.
        ...(situacao && situacao !== "adiado" && { situacao }),
        inicio: instanteDeBrasilia(dia, hora),
      }));
    }
    case "sede":
      semSobras(1);
      return lancar((atual) => ({ ...atual, sede: resto[0] ?? "" }));
    case "canal": {
      if (resto.length === 0) falhar(`Informe o canal: ${CANAIS.join(", ")} ou a-definir.`);
      const semCanal = resto.length === 1 && resto[0] === "a-definir";
      // Quem recusa um canal desconhecido é a validação, ao gravar.
      return lancar((atual) => ({ ...atual, canais: semCanal ? [] : (resto as Canal[]) }));
    }
    case "sorteio":
      return gravar({ ...manual, sorteios: { ...manual.sorteios, [alvo]: resto } }, (lido) =>
        descreverGrupo(alvo, lido, acervo),
      );
    case "apagar": {
      semSobras(0);
      acharPartida();
      const { [alvo]: apagado, ...outros } = manual.partidas;
      if (!apagado) falhar(`${alvo} não tem lançamento.`);
      return gravar({ ...manual, partidas: outros }, (lido) => {
        const original = montar(lido, acervo).find(({ id }) => id === alvo)!;
        return `agora:  ${descrever(original, acervo)}`;
      });
    }
    case "apagar-sorteio": {
      semSobras(0);
      const { [alvo]: apagado, ...outros } = manual.sorteios;
      if (!apagado) falhar(`O grupo ${alvo} não tem sorteio lançado.`);
      return gravar({ ...manual, sorteios: outros }, (lido) => descreverGrupo(alvo, lido, acervo));
    }
    default:
      return falhar(comando ? `Comando desconhecido: ${comando}\n\n${AJUDA}` : AJUDA);
  }
};
