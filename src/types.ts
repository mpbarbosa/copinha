/** Formatos compartilhados entre servidor e cliente. Comece por aqui. */

export type Fase = "grupos" | "fase2" | "fase3" | "oitavas" | "quartas" | "semi" | "final";

export type Situacao = "agendado" | "ao-vivo" | "encerrado" | "adiado" | "wo";

/**
 * A tabela da FPF distingue "Record" de "Record, TV aberta" e não explica a
 * primeira. Os dois casos ficam separados para não prometer TV aberta à toa.
 */
export type Canal = "paulistao" | "cazetv" | "record" | "record-tv-aberta";

export interface Clube {
  /** Identidade e endereço: `/clube/<id>`. Não muda depois de publicado. */
  id: string;
  nome: string;
  uf: string;
  /** Nome e UF exatamente como na tabela da FPF. */
  nomeFpf: string;
}

export interface Sede {
  id: string;
  /** Como o torneio chama a sede; na capital, é o nome do clube ou centro. */
  nome: string;
  cidade: string;
  estadio: string;
  /** Aproximada quando não achamos o estádio, só a rua ou a cidade. */
  posicao: { latitude: number; longitude: number; aproximada?: true };
}

export interface Grupo {
  numero: number;
  sede: string;
  clubes: string[];
}

/** Quem ocupa um lado da partida: já definido, ou ainda por definir. */
export type Vaga =
  | { tipo: "clube"; clube: string }
  | { tipo: "grupo"; grupo: number; posicao: 1 | 2 }
  | { tipo: "vencedor"; partida: string };

export interface Partida {
  /** `g08-1` nos grupos; `mm-01` a `mm-63` no mata-mata. */
  id: string;
  /** Número do jogo na tabela da FPF; só a 1ª fase usa esta numeração. */
  numeroFpf?: number;
  fase: Fase;
  grupo?: number;
  /** Instante em UTC. Nulo até a FPF publicar. */
  inicio: string | null;
  sede: string | null;
  mandante: Vaga;
  visitante: Vaga;
  situacao: Situacao;
  gols: [number, number] | null;
  penaltis?: [number, number];
  cartoes?: { vermelhos: [number, number]; amarelos: [number, number] };
  canais: Canal[];
  /** Presente só num jogo ao vivo cujo placar pode estar velho. `desde`: a última confirmação. */
  desatualizada?: { desde: string | null };
}

/** O que o ESPN informou sobre um jogo, já na nossa ordem de mandante e visitante. */
export interface PlacarEspn {
  /** Número do jogo no ESPN. */
  evento: string;
  situacao: "agendado" | "ao-vivo" | "encerrado" | "adiado";
  gols: [number, number] | null;
  penaltis?: [number, number];
}

/** O que uma pessoa informou sobre um jogo. Campo ausente não altera a tabela. */
export interface Lancamento {
  situacao?: Situacao;
  gols?: [number, number];
  /** Só num mata-mata empatado. */
  penaltis?: [number, number];
  cartoes?: Partida["cartoes"];
  /** Novo horário, em UTC. */
  inicio?: string;
  sede?: string;
  /** Substitui os canais da tabela. Vazio: a FPF ainda vai informar. */
  canais?: Canal[];
}

/** Conteúdo de `manual.json`, gravado pelo comando `lancar` e só lido pelo site. */
export interface Manual {
  atualizadoEm: string | null;
  partidas: Record<string, Lancamento>;
  /** Por número do grupo: os clubes empatados, na ordem sorteada pela FPF. */
  sorteios: Record<string, string[]>;
}

/** Toda resposta de dados diz de onde veio e de quando é. */
export interface Envelope<T> {
  /** A fonte de maior peso entre as que mudaram algo nesta resposta. */
  source: "tabela-fpf" | "espn" | "lancamento-manual" | "sumulas-fpf";
  note: string;
  updatedAt: string;
  data: T;
}

/** Clubes que ocupariam as vagas de uma partida se os grupos acabassem agora. */
export interface Provisorios {
  mandante?: string;
  visitante?: string;
}

/** `GET /api/partidas`. Os sorteios vão junto porque a classificação é calculada no navegador. */
export interface RespostaDePartidas extends Envelope<Partida[]> {
  sorteios: Manual["sorteios"];
  /** Pelo `id` da partida da 2ª fase; só as que têm alguma vaga provisória. */
  provisorios: Record<string, Provisorios>;
}

export interface Artilheiro {
  /** Nome curto: a súmula traz o completo, que não sai do servidor. */
  nome: string;
  clube: string;
  gols: number;
  /** Quantos dos gols foram de pênalti. */
  penaltis: number;
}

/** `GET /api/artilharia`, do maior ao menor número de gols. Vazia até a primeira súmula. */
export interface RespostaDaArtilharia extends Omit<Envelope<Artilheiro[]>, "updatedAt"> {
  updatedAt: string | null;
  /** Jogos terminados e, entre eles, os que já tiveram a súmula lida. */
  jogos: { encerrados: number; comSumula: number };
}
