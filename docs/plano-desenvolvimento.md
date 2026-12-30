# Plano de desenvolvimento: Copinha 2027

Site para acompanhar a 57ª Copa São Paulo de Futebol Júnior (2 a 25 de janeiro de 2027).
Escrito em 26/12/2026.

## 1. Resumo

- **O prazo manda no escopo.** A bola rola em **2/1/2027, às 12h45**, sete dias depois deste
  plano. O site estreia com tabela, grupos e páginas de clube. O mata-mata precisa estar pronto
  até 11/1, e o resto entra durante o torneio.
- **Layout do copa2026, arquitetura do brasileirao.** O primeiro dá a composição das telas. O
  segundo dá URLs próprias, módulos puros, tolerância a falhas da fonte e deploy.
- **O maior risco é a fonte de placares.** Nenhuma API gratuita e documentada foi confirmada. A
  proposta é usar o placar do ESPN atrás de um adaptador, com lançamento manual como garantia.
- **O regulamento muda o código.** Os cruzamentos são fixos, não há melhores terceiros nem
  prorrogação, e o desempate usa cartões, um dado que o ESPN não entrega.

## 2. O torneio

Fonte: [Regulamento Específico da FPF][reg], de 15/12/2026, lido na íntegra.

### 2.1 Fases

| Fase | Nome no site | Clubes | Jogos | Partidas | Datas |
|---|---|---:|---:|---|---|
| 1ª | Fase de grupos | 128 | 192 | | 2 a 11/1 |
| 2ª | 2ª fase | 64 | 32 | 1 a 32 | 12 e 13/1 |
| 3ª | 3ª fase | 32 | 16 | 33 a 48 | 14 e 15/1 |
| 4ª | Oitavas | 16 | 8 | 49 a 56 | 16 e 17/1 |
| 5ª | Quartas | 8 | 4 | 57 a 60 | 18 e 19/1 |
| 6ª | Semifinais | 4 | 2 | 61 e 62 | 21 e 22/1 |
| 7ª | Final | 2 | 1 | 63 | 25/1, Pacaembu |

São 255 jogos. Os 32 grupos têm 4 clubes, jogam em turno único e classificam os 2 primeiros.

### 2.2 Regras que viram código

| Regra | Artigo | Consequência |
|---|---|---|
| 1º do grupo ímpar × 2º do par seguinte, e vice-versa | 5º | Chave calculável desde o primeiro dia |
| Vencedor da partida 2n−1 × vencedor da 2n | 6º a 10 | Árvore fixa, sem sorteio |
| Empate no mata-mata vai direto aos pênaltis | 12 | Não existe estado de prorrogação |
| Vitória nos pênaltis vale 1 ponto extra | 13 | Afeta só a "melhor campanha" |
| Desempate: vitórias, saldo, gols pró, vermelhos, amarelos, confronto direto (só entre 2 clubes), sorteio | 14 | Ver 5.3 |
| Mandos, datas e locais são definidos pela FPF e podem mudar | 2º e 37 | Mata-mata aceita data e estádio vazios |
| Dois amarelos suspendem; cartões zeram após a 1ª fase, salvo suspensão pendente | 52 e 53 | Só relevante se houver dados de cartões |
| Paradas de hidratação aos 22 e aos 67 minutos | 55 | Mais um motivo para não estimar o minuto do jogo |

A chave se divide em **8 setores de 4 grupos** (1–4, 5–8, …, 29–32). Cada setor classifica um
clube às quartas, o que resolve a exibição de 63 jogos no celular.

### 2.3 Transmissão

A [tabela da FPF][tab] indica um canal para cada um dos 192 jogos da 1ª fase:

| Canal | Jogos |
|---|---:|
| YouTube do Paulistão | 164 |
| CazéTV | 18 |
| Record, com a indicação "TV aberta" | 6 |
| Record, sem indicação | 4 |

A FPF não explica o que distingue os dois casos da Record; o site mantém a diferença. A XSports,
citada em notícias, não aparece na tabela.

## 3. O que vem de cada referência

### 3.1 Do copa2026 (`agora_na_copa_2026`): a composição

| Tela | Padrão a reproduzir | Adaptação |
|---|---|---|
| Moldura | Cabeçalho fixo com marca e ações; menu horizontal rolável em pílula | De 12 abas para 6 |
| Início | Indicadores em cartões e blocos em duas colunas | Jogos do dia ao lado de Meu time |
| Ao vivo | Placar grande, "Onde assistir", faixa de seleção de jogos | Muitos jogos simultâneos: lista com filtros antes do detalhe |
| Partidas | Lista compacta: agendadas, ao vivo, encerradas | Navegação por dia |
| Grupos | Cartões em grade de 1 a 4 colunas, com linhas verdes e vermelhas | 32 cartões, com filtro e busca |
| Clubes | Cartões por grupo, com escudo, pontos e até onde o clube chegou | Busca por nome ou estado |
| Mata-mata | Colunas por fase, vagas provisórias, destaque dos jogos de origem | Seletor de setor; colunas completas só no desktop |

Identidade: Anton em títulos e placares, Archivo Narrow em textos densos, JetBrains Mono em
relógios e números, com tema claro e escuro.

### 3.2 Do brasileirao (`portal_brasileirao`): os padrões

| Padrão | Origem | Uso aqui |
|---|---|---|
| Um processo Express servindo API e site | `server.ts` | Igual, porém menor |
| Lógica pura em `*-core.ts`, sem rede nem disco | raiz do projeto | Igual |
| Resposta com `source`, `note`, `updatedAt`, `data` | `envelope-core.ts` | Igual |
| Cache e disjuntor diante da fonte | `cache-core.ts`, `circuit-breaker-core.ts` | Copiar |
| Placar não regride após reinício | `match-state-store.ts` | Adaptar ao novo `Match` |
| URL própria por página, com SEO e prévia de link | `route-core.ts`, `seo-core.ts` | Adaptar |
| Cores por significado, com contraste testado | `src/index.css`, `design-tokens-core.ts` | Trocar os valores pela paleta do copa2026 |
| "Meu time" e escudo com iniciais de reserva | `MeuTime.tsx`, `ClubCrest.tsx` | Copiar |
| Pacote imutável com verificação e retorno automático | `ci.yml`, `shell_scripts/06` e `07` | Adaptar |

**Quando as duas divergirem**, a composição visual segue o copa2026 e a estrutura do código segue
o brasileirao. Por isso não adotamos os `theme === ... ? ... : ...` espalhados do copa2026.

**Fora do escopo:** contas e login, projeção estatística, elencos, chat, anúncios, idiomas além do
português e painel de tráfego.

**Forma de reaproveitar:** repositório limpo, copiando módulos escolhidos. Clonar o brasileirao
traria um `server.ts` de 1.732 linhas e regras de pontos corridos que não servem aqui.

## 4. Fontes de dados

### 4.1 Avaliação

| Fonte | O que foi verificado | Decisão |
|---|---|---|
| [Tabela da FPF (PDF)][tab] | Oficial. Lida em 27/12: 192 jogos com data, hora, estádio e canal | **Fonte da agenda** |
| ESPN (`bra.saopaulo_youth_cup`) | Em 2026: 255 de 255 jogos, 128 clubes, estádio em todos, pênaltis em 15 dos 18 jogos assim decididos. Sem gols por autor nem cartões. Os dias 2 e 3/1/2027 ainda vêm vazios | **Placar principal, com ressalvas** |
| [API Futebol][apif] | Tem página da [Copinha 2026 ao vivo][apif-copinha]. O plano Flexível custava R$ 99 por campeonato/mês quando avaliado no brasileirao. A documentação prevê gols e cartões; o detalhe para a Copinha não foi confirmado | **Alternativa paga** |
| Súmulas da FPF (PDF) | Oficiais, uma por jogo. Em 2026: 255 de 255, com autor, tipo e minuto dos 706 gols, cartões e os 18 placares de pênaltis | **Fonte escolhida para a artilharia**; ver 4.3 |
| Lançamento manual | Não depende de terceiros | **Garantia obrigatória** |
| [Minutelab][mini] | Tem a agenda, mas os termos proíbem coleta automatizada e redistribuição | Não usar |
| football-data.org | A Copinha não consta na página de cobertura | Não usar |
| TheSportsDB, API-Football | Acesso recusado; cobertura não verificada | Não considerar agora |

**Ressalvas do ESPN:** o endpoint não é documentado, pode mudar ou sair do ar e não tem licença de
uso conhecida. A cobertura de 2026 foi medida depois do torneio, então prova que os resultados
chegam, mas **não** com que atraso. Isso só se mede em 2/1.

### 4.2 Fluxo

```text
Tabela FPF (PDF) -> extrair-tabela -> src/data/tabela-fpf.json (versionado)
                                          |
ESPN -> adaptador -> valida e casa -------+-> junção -> /api/* -> páginas
                                          |
manual.json (no servidor)      -----------+   o lançamento manual prevalece
```

- **A agenda é nossa.** O ESPN só atualiza placar e situação; nunca cria nem remove jogos.
- **Identificadores próprios:** `g08-3` na fase de grupos e `mm-01` a `mm-63` no mata-mata.
- **O casamento usa data e par de clubes.** 85 dos 128 clubes jogaram em 2026 e já têm o número do
  ESPN em `apelidos-espn.ts`; os outros são achados pelo nome. Jogo sem par gera aviso em
  `/api/health`; nunca é adivinhado. ("Forte S20", no ESPN, é o Forte, do Espírito Santo, e não o
  Fortaleza, como este plano dizia.)
- **W.O., cancelado e abandonado** no ESPN não são traduzidos: dependem da FPF e entram à mão.
- **Correção manual sem novo deploy:** o servidor relê `manual.json` quando ele muda. É a
  ideia da ADR-0002 do copa2026, que ficou como proposta.
- **Consulta** a cada 30 s com jogo em andamento e a cada 10 min fora disso, uma única vez para
  todos os visitantes. Em queda, as tentativas se espaçam até 5 min. A cada 10 min o servidor
  também relê ontem e hoje, os dias com jogo sem resultado e os dois próximos dias de jogos.
- **Memória em disco:** os últimos placares ficam em `/var/cache/copinha/espn.json` e sobrevivem a
  reinício e publicação. Se o arquivo se perder, a consulta seguinte o refaz.

### 4.3 Súmulas da FPF

Medidas em 29/12/2026, com a edição de 2026 inteira, em
`https://conteudo.fpf.org.br/sumulas/2026/4575/<jogo>.pdf`, com `<jogo>` de 1 a 255.

- **Gols:** a soma por autor, com o gol contra valendo para o outro lado, deu o placar oficial nos 255
  jogos. Foram 706 gols, 17 deles contra, e o topo confere com a lista publicada pela imprensa.
- **Pênaltis:** os 18 jogos decididos assim trazem o placar, inclusive os três em que o ESPN o omitiu ou
  registrou vitória por um gol. Também há cartões, que o desempate do grupo exige e o ESPN não dá.
- **Prazo:** metade saiu até 74 minutos depois do jogo e 90% até cerca de 3 horas; a mais lenta levou
  16 horas. Serve para artilharia, não para o ao vivo.
- **Atletas:** cada um tem número de registro, que separa homônimos. O apelido entre parênteses nem
  sempre ajuda: muitas vezes é só o primeiro nome.

**Em aberto:** o número que substitui o `4575` em 2027 só aparece com as primeiras súmulas; não
encontramos regra de uso, porque o site principal da FPF recusa leitura automática. A súmula traz
nome completo e registro de atletas, muitos menores. O servidor guarda nome, apelido, clube e gols, num
arquivo que só o serviço lê, e a API mostra apenas um nome curto. Nenhum PDF nem nome real entra no
repositório.

## 5. Arquitetura

### 5.1 Estrutura

React 19, Vite, TypeScript, Tailwind v4, Express e Node 22, como no brasileirao.

```text
server.ts                 rotas, cache e chamadas externas
tabela-core.ts            traduz a tabela da FPF (feito)
classificacao-core.ts     pontos, desempate e situação no grupo
chave-core.ts             os 63 cruzamentos e quem ocupa cada vaga (feito)
agenda-core.ts            jogos por dia, ao vivo e próximos
atualidade-core.ts        quando um "ao vivo" está velho
espn-core.ts              tradução e validação do ESPN (feito)
espn-store.ts             consulta em ciclo e último estado, em disco (feito)
manual-core.ts            validação e junção das correções
lancamento-core.ts        os comandos de lançamento
clube-core.ts, sede-core.ts, route-core.ts, seo-core.ts
src/types.ts              formatos compartilhados
src/data/                 clubes, grupos, sedes, partidas, apelidos
src/components/           uma tela por arquivo e peças comuns
scripts/                  extrair-tabela, publicar, servidor/
tests/, tests/e2e/
```

### 5.2 Modelo

```ts
type Fase = "grupos" | "fase2" | "fase3" | "oitavas" | "quartas" | "semi" | "final";
type Situacao = "agendado" | "ao-vivo" | "encerrado" | "adiado" | "wo";

/** Uma vaga: clube definido, posição de grupo ou vencedor de outra partida. */
type Vaga =
  | { tipo: "clube"; clube: string }
  | { tipo: "grupo"; grupo: number; posicao: 1 | 2 }
  | { tipo: "vencedor"; partida: string };

interface Partida {
  id: string;
  fase: Fase;
  grupo?: number;
  inicio: string | null;    // nulo até a FPF publicar
  sede: string | null;
  mandante: Vaga;
  visitante: Vaga;
  situacao: Situacao;
  gols: [number, number] | null;
  penaltis?: [number, number];
  cartoes?: { vermelhos: [number, number]; amarelos: [number, number] };
  canais: string[];
}
```

### 5.3 Decisões

1. **Desempate honesto.** Se o empate chegar aos cartões e eles não estiverem lançados, a linha
   mostra "desempate pendente" em vez de uma ordem inventada. O dado entra à mão, pela súmula. O
   sorteio também é lançado à mão. Se os cartões reduzirem um empate de três a dois clubes, o
   confronto direto passa a valer entre esses dois: é a nossa leitura da alínea f, que não trata
   do caso.
2. **Vaga provisória não é vaga garantida.** Uma vaga de grupo só vira definitiva quando a posição
   está matematicamente decidida.
3. **Sem minuto de jogo.** Mostramos "ao vivo" e o placar, como o brasileirao já decidiu.
   Um placar ao vivo sem confirmação há mais de 3 minutos aparece como "Placar desatualizado",
   com a hora da última confirmação. O mesmo vale para jogo "ao vivo" 3 horas depois do início.
4. **O classificado vem dos pênaltis**, nunca do placar: 2 × 2 com 4 a 2 nos pênaltis.
5. **Horários em UTC, dias em Brasília.** Um jogo às 21h30 já é o dia seguinte em UTC.
6. **Clubes homônimos têm identificadores distintos:** Portuguesa e Portuguesa Santista, São
   Bernardo FC e EC São Bernardo, América (SP, RJ, RN e MG), Botafogo (RJ e SP), entre outros.

### 5.4 API

| Rota | Conteúdo |
|---|---|
| `GET /api/partidas` | Os 255 jogos, com placar e vagas resolvidas, as vagas provisórias e os sorteios lançados |
| `GET /api/health` | Versão, fonte ativa, idade do último dado, jogos sem par |

Classificação, clubes, sedes e chave saem dessas respostas e dos dados embutidos no site.

## 6. Telas

| Endereço | Tela | Conteúdo |
|---|---|---|
| `/` | Início | Meu time, ao vivo, jogos de hoje, números do torneio |
| `/ao-vivo` | Ao vivo | Em andamento, a seguir, recém-encerrados |
| `/jogos/2027-01-03` | Jogos | Agenda do dia, com filtros de clube, cidade e canal |
| `/grupos` e `/grupo/8` | Grupos | Os 32 cartões; tabela, jogos e sede de um grupo |
| `/mata-mata`, `/mata-mata/3` e `/mata-mata/final` | Mata-mata | Chave por setor, com vagas provisórias; das quartas em diante, vista única |
| `/campeao` | Campeão | Campeão, vice, final e campanha; antes da final, o jogo a disputar |
| `/artilharia` | Artilharia | Gols por atleta, com busca; os cinco primeiros também no Início |
| `/clubes` e `/clube/corinthians` | Clubes | Busca; campanha e caminho possível até a final |
| `/partida/g08-1` | Partida | Placar, canais, estádio e situação do grupo |
| `/sedes` e `/sede/sorocaba` | Sedes | Mapa e lista; estádio, grupo e jogos de uma sede |

O menu traz Início, Ao vivo, Jogos, Grupos, Mata-mata, Clubes e Sedes.

- **Celular primeiro**, a partir de 360 px, com toques de no mínimo 44 px.
- **Grupos:** o grupo do meu time vem primeiro. A tabela compacta mostra P, J, V e SG, e abre o
  restante ao toque.
- **Mata-mata:** um setor por vez, e das quartas em diante uma vista única. Toda vista tem
  4, 2 e 1 jogos: um painel por fase, lado a lado no desktop e empilhados no celular. Apontar
  um jogo destaca os dois de onde vêm os clubes.
- **Acessibilidade:** a situação nunca depende só da cor, e as tabelas usam marcação real.

## 7. Etapas

As datas são limites ditados pelo calendário do torneio, não estimativas de esforço.

### Etapa 0: dados e base (até 28/12)

- [x] Obter a [tabela da FPF][tab] e extrair os 192 jogos da 1ª fase
- [x] Conferir clubes, grupos, sedes e canais com o Apêndice A
- [x] Criar o projeto, os tipos e a verificação automática (tipos, testes, build)
- [x] Escrever `CLAUDE.md` e `CONTEXT.md`, com o vocabulário do torneio

**Pronto quando** um teste confirma 128 clubes únicos, 32 grupos de 4, 192 jogos, 6 por grupo e
cada par se enfrentando uma vez.

### Etapa 1: site navegável (até 30/12)

- [x] Moldura, temas, rotas e peças comuns
- [x] Início, Jogos, Grupos, Clubes, Clube e Partida
- [x] `classificacao-core.ts` com todos os critérios do artigo 14
- [x] Endereço, servidor e deploy; primeira publicação

**Pronto quando** o site está no ar com a agenda completa, mesmo sem placares.

### Etapa 2: placares (até 1/1)

- [x] Adaptador do ESPN, apelidos dos clubes e memória em disco
- [x] Lançamento manual e [procedimento de operação](operacao.md) escrito
- [x] Tela Ao vivo, com aviso de dado desatualizado
- [x] Ensaio com os 192 jogos de grupo de 2026 (`tests/ensaio-2026.test.ts`): as 32 tabelas e os 64
  classificados bateram. Em 2026 só pontos, saldo e gols pró decidiram posições; vitórias, cartões,
  confronto direto e sorteio seguem cobertos apenas por casos montados
- [x] Tabela de pontos na página de cada grupo, com desempate pendente e vaga garantida
- [ ] Congelar mudanças arriscadas na noite de 1/1

**Pronto quando** o ensaio de 2026 chega aos classificados corretos e o site segue funcionando com o
ESPN desligado.

### Marco: abertura (2/1, 12h45)

Acompanhar os jogos do dia e medir o atraso do ESPN. **Se os jogos não aparecerem ou o atraso for
inaceitável**, lançar à mão no mesmo dia e decidir sobre a API Futebol.

### Etapa 3: mata-mata (até 11/1)

- [x] `chave-core.ts`: os 63 cruzamentos, conferidos com o texto da FPF, e as vagas provisórias e
  definitivas
- [x] Levar a chave ao servidor: ESPN, lançamento manual com pênaltis e `/api/partidas`
- [x] Tela por setor, página de cada jogo e o mata-mata nas outras telas
- [x] "Caminho até a final" na página do clube (`caminho-core.ts`): adversários possíveis em cada
  fase, conferidos com os 128 clubes de 2026
- [x] Ensaio com os 63 jogos de mata-mata de 2026, até o campeão (Cruzeiro, 2 × 1 no São Paulo).
  Em três jogos decididos nos pênaltis o ESPN divergiu da Wikipédia: um veio como 0 × 0 sem os
  pênaltis e dois como vitória por um gol. O classificado foi sempre o mesmo. Empate sem pênaltis
  não avança ninguém até o lançamento manual
- [x] Processo para incluir data, sede e canal quando a FPF publicar cada fase: `lancar horario`,
  `sede` e `canal`, em [operação](operacao.md)

**Pronto quando** os 63 cruzamentos conferem com os artigos 5º a 10.

### Etapa 4: refinamento (12 a 25/1)

- [x] Imagem de compartilhamento por partida (`imagem-core.ts` e `imagem-store.ts`). Só traz placar de
  jogo terminado, porque os aplicativos guardam a imagem. Com as 255 desenhadas, o processo chegou a
  175 MB dos 256 permitidos
- [x] Mapa das sedes (`mapa-core.ts`): estado e Grande São Paulo, desenhados em SVG, sem serviço externo.
  Contornos do IBGE e posições do OpenStreetMap; as de Cosmópolis e do Terceiro Milênio são aproximadas
- [x] Artilharia, pelas súmulas da FPF (seção 4.3): `sumula-core.ts` lê o PDF, `artilharia-core.ts` soma e
  `sumula-store.ts` busca. Ensaiada com as 255 súmulas de 2026
- [ ] Ligar a artilharia com o número de 2027, em 2 ou 3/1 ([operação](operacao.md))
- [ ] Cartões e pênaltis pelas mesmas súmulas
- [x] Tela de campeão (`campeao-core.ts`), em `/campeao`: campeão, vice, final e campanha. Uma faixa no
  Início, no Ao vivo, no Mata-mata e na página do clube leva a ela. Tudo aparece sozinho quando a final
  tem vencedor; se ela for aos pênaltis e o ESPN os omitir, é preciso lançá-los à mão

### Etapa 5: encerramento (após 25/1)

- [ ] Congelar os dados finais e desligar as consultas externas
- [ ] Registrar o que serve para a edição de 2028

**Se o prazo apertar, cortar nesta ordem:** páginas de sede, números do Início, filtros de cidade e
canal, tema escuro. **Não cortar:** agenda, grupos, lançamento manual e deploy com retorno.

## 8. Testes

| Nível | Cobertura |
|---|---|
| Unidade | Cada critério de desempate isolado, empate triplo, cruzamentos, dia em Brasília, dados malformados |
| Dados | Contagens da etapa 0; todo clube, sede e apelido referenciado existe |
| Ensaio | Edição de 2026 completa, do primeiro jogo ao campeão |
| Navegador | Cada tela no celular e no desktop, nos dois temas, com a fonte externa desligada |
| Publicação | `/api/health` responde com a versão recém-publicada |

## 9. Publicação

Os dois sites de referência resolvem para o mesmo endereço IP. A proposta é usar esse servidor, em
`copinha.mpbarbosa.com`, no ar desde 27/12.

- **Porta própria** (3003), aberta só para o nginx local.
- **Sem `default_server`:** outro site já o declara, e dois blocos assim na mesma porta impedem o
  nginx de carregar. Uma configuração recusada é desfeita antes de o nginx recarregar.
- **Node 22 com caminho explícito**, pois o padrão desse servidor é outro.
- **Usuário, pasta e serviço próprios**, com limite de 256 MB de memória.
- **Nada é compilado nem instalado por `npm` no servidor**, que tem pouca memória: o Express vai
  dentro do pacote.
- Antes de instalar, medir memória livre com os serviços atuais em execução.

O CI testa o pacote e o guarda como release `deploy-<commit>` no GitHub. Uma pessoa publica:

1. `scripts/publicar.sh medir`: estado do servidor; só lê.
2. `scripts/publicar.sh servico`: usuário, pasta e serviço. Uma vez.
3. `scripts/publicar.sh versao`: instala o pacote de `main`, confere o commit no ar e volta à versão
   anterior se a nova não responder. Com um commit antigo, serve para voltar no tempo.
4. `scripts/publicar.sh dominio`: nginx e certificado. Uma vez, depois do registro
   `A copinha` no DNS (Cloudflare, sem proxy).

DNS, permissões na AWS e alterações no servidor dependem de aprovação específica.

## 10. Riscos

| Risco | Impacto | Resposta |
|---|---|---|
| ESPN não cobre 2027, atrasa ou muda | Alto | Lançamento manual pronto antes da estreia; API Futebol como alternativa |
| Prazo de 7 dias | Alto | Mata-mata fora da estreia; ordem de corte definida |
| Nomes de clubes não casam | Médio | Apelidos testados com 2026; alerta para jogo sem par |
| FPF altera data, horário ou local | Médio | Correção manual sem deploy |
| Empate depende de cartões | Médio | "Desempate pendente" e consulta à súmula |
| Novo serviço prejudica os vizinhos | Alto | Medir antes; limite de memória no serviço |

**Marcas:** escudos e nomes pertencem aos clubes. A estreia usa iniciais e cores; escudos entram
com origem e crédito registrados. O rodapé declara que o site é independente, sem vínculo com a FPF.

**Atletas menores de idade:** a competição aceita nascidos até 2011. O site não terá perfil, foto
ou data de nascimento de atletas. Se houver artilharia, apenas nome, clube e gols.

## 11. Decisões em aberto

| Decisão | Recomendação | Limite |
|---|---|---|
| Fonte de placares | Começar com ESPN e lançamento manual | 28/12 |
| Assinar a API Futebol | Só se o ESPN falhar ou se gols e cartões forem essenciais | 2/1 |
| Quem lança placares, e em que horários | Definir antes da estreia | 1/1 |
| Endereço | `copinha.mpbarbosa.com` | 29/12 |
| Nome do site | "Agora na Copinha 27", na linha do copa2026 | 29/12 |

## Apêndice A: grupos

Fonte: [Gazeta Esportiva][ge] e [365Scores][365], **conferida com a tabela da FPF** em 27/12. Os
nomes usados no site estão em `src/data/clubes.ts`.

| G | Sede | Clubes |
|---:|---|---|
| 1 | Votuporanga | Votuporanguense, Fortaleza-CE, Mirassol, Paulistano-MT |
| 2 | José Bonifácio | José Bonifácio, América-RJ, Guarani, Olímpico-SE |
| 3 | São José do Rio Preto | América-SP, Grêmio-RS, Araucária-PR, Athletic-MG |
| 4 | Olímpia | Olímpia, Goiás-GO, Red Bull Bragantino, Juventude Samas-MA |
| 5 | Assis | Vocem, Vitória-BA, CSA-AL, Fluminense-PI |
| 6 | Presidente Prudente | Grêmio Prudente, Chapecoense-SC, Bangu-RJ, Rio Branco-ES |
| 7 | Embu das Artes | Referência, América-RN, Sertãozinho, Monte Roraima-RR |
| 8 | Sorocaba | Real Soccer, Corinthians, Cerrado-GO, Tirol-CE |
| 9 | Franca | Francana, Atlético-MG, Ponte Preta, União-TO |
| 10 | Patrocínio Paulista | Meia Noite, Cuiabá-MT, Coimbra-MG, CSE-AL |
| 11 | Jaú | XV de Jaú, Bahia-BA, Novorizontino, Ji-Paraná-RO |
| 12 | Tietê | Comercial de Tietê, Náutico-PE, Ituano, Macapá-AP |
| 13 | Ribeirão Preto | Comercial de Ribeirão Preto, Botafogo-RJ, Capivariano, QFC-RN |
| 14 | Cravinhos | I9, Coritiba-PR, Botafogo-SP, União/ABC-MS |
| 15 | São Carlos | Grêmio São-Carlense, São Paulo, Quixadá-CE, Capitão Poço-PA |
| 16 | Paulínia | Paulinense, Avaí-SC, Noroeste, São José-RS |
| 17 | Cosmópolis | Cosmopolitano, Remo-PA, Água Santa, Madureira-RJ |
| 18 | Araras | União São João, Santos, Itabaiana-SE, Porto Vitória-ES |
| 19 | Guarulhos | Flamengo de Guarulhos, Ceará-CE, XV de Piracicaba, Campo Grande-MS |
| 20 | São Paulo (Terceiro Milênio) | Terceiro Milênio, Retrô-PE, Portuguesa, Tailândia-PA |
| 21 | Mogi das Cruzes | União Mogi, Vasco-RJ, Camaçariense-BA, Barra-SC |
| 22 | Itaquaquecetuba | Itaquaquecetuba, América-MG, Ferroviária, Sobradinho-DF |
| 23 | Taubaté | Taubaté, Internacional-RS, Independência-AC, GA Sampaio-RR |
| 24 | Guaratinguetá | Atlético Guaratinguetá, Vila Nova-GO, São José-SP, Rio Grande-RN |
| 25 | Barueri | Palmeiras, Santa Cruz-PE, Cascavel-PR, Pinheiro-MA |
| 26 | Santana de Parnaíba | Sfera, Juventude-RS, Fluminense de Feira-BA, São Paulo-AP |
| 27 | Osasco | Osasco Sporting, Fluminense-RJ, Nacional Fast Clube-AM, Batalhão-TO |
| 28 | São Paulo (Centro Olímpico) | Centro Olímpico, CRB-AL, Portuguesa Santista, Sampaio Corrêa-RJ |
| 29 | São Paulo (Nacional) | Nacional, Sport-PE, São Bernardo FC, Patriotas-PR |
| 30 | São Paulo (Juventus) | Juventus, Criciúma-SC, EC São Bernardo, Canaã-DF |
| 31 | Santo André | Santo André, Cruzeiro-MG, Treze-PB, Amadense-SE |
| 32 | São Paulo (Ibrachina) | Ibrachina, Atlético-GO, Brasiliense-DF, Paysandu-PA |

A Gazeta lista "Portuguesa" nos grupos 20 e 28 e "São Bernardo" nos grupos 29 e 30. O 365Scores
os distingue, e essa é a versão usada acima.

## Apêndice B: referências

- [Regulamento Específico da 57ª Copa São Paulo][reg] (FPF)
- [Tabela da 1ª fase][tab] (FPF)
- [Tabela detalhada, horários e transmissão][ge] (Gazeta Esportiva, 16/12/2026)
- [Tabela e regulamento][ocf] (O Curioso do Futebol, 15/12/2026)
- [Grupos, sedes e regulamento][365] (365Scores, 25/11/2026)
- [API Futebol para máquinas][apif] e avaliação em `portal_brasileirao/docs/data-sources.md`
- [copa2026.mpbarbosa.com](https://copa2026.mpbarbosa.com): código em `agora_na_copa_2026`
- [brasileirao.mpbarbosa.com](https://brasileirao.mpbarbosa.com): código em `portal_brasileirao`

[reg]: https://futebolpaulista.com.br/Repositorio/Noticia/33717/33717_15122026194011_1.pdf
[tab]: https://futebolpaulista.com.br/Repositorio/Noticia/33717/33717_15122026192424_0.pdf
[ge]: https://www.gazetaesportiva.com/campeonatos/copa-sao-paulo/fpf-divulga-tabela-detalhada-da-copinha-2027-veja-datas-horarios-e-onde-assistir/
[ocf]: https://www.ocuriosodofutebol.com.br/2026/12/fpf-divulga-tabela-regulamento-copinha-2027.html
[365]: https://www.365scores.com/pt-br/news/magazine/copinha-2027-grupos-sedes-regulamento-onde-assistir/
[apif]: https://www.api-futebol.com.br/ai.md
[apif-copinha]: https://api-futebol.com.br/campeonato/copa-sao-paulo-de-futebol-jr/2026/ao-vivo
[mini]: https://minutelab.com.br/terms
