# Operação: placares lançados à mão

Como manter o site certo durante o torneio. O lançamento chega ao servidor sem publicar uma versão
nova, e as páginas abertas o mostram em até 30 segundos. O placar lançado prevalece sobre qualquer
outra fonte até ser apagado.

## Com o ESPN funcionando

O site lê os placares do ESPN sozinho, a cada 30 segundos durante os jogos. Lance à mão só o que ele
não trouxer, trouxer errado ou não informar: cartões, sorteio, W.O. e mudanças de data ou sede.

- **Lançou `ao-vivo` ou `encerrado`? O ESPN deixa de valer para aquele jogo.** Quando ele se
  recuperar, use `lancar apagar <jogo>` para voltar a segui-lo.
- **Cartões não precisam do placar:** `lancar cartoes` completa o que veio do ESPN.
- **Veja `/api/health` antes e durante os jogos:**

| Sinal | O que fazer |
|---|---|
| `espn.avisos` com "clube desconhecido" | Acrescente o número entre parênteses em `src/data/apelidos-espn.ts` e publique. Até lá, lance à mão |
| `espn.avisos` com "na tabela é" | O horário do ESPN difere do nosso. Confira na FPF |
| `espn.avisos` com "situação sem tradução" | Provável W.O. ou jogo interrompido. Confira na FPF e lance à mão |
| `espn.falhasSeguidas` acima de 0 | O ESPN não responde. Ficam os últimos placares; lance à mão se demorar |
| "Placar desatualizado" no site | O ESPN não confirma aquele jogo há mais de 3 minutos. Lance o placar à mão |
| `semVencedor` com algum jogo | Mata-mata encerrado sem dizer quem passou. Lance o placar com os pênaltis |
| `manual.divergemDoEspn` | Jogo que o ESPN encerrou com outro resultado. Confira e corrija ou apague o lançamento |

## Antes de cada dia de jogos

1. Na pasta do projeto, confira o acesso ao servidor. O comando só lê, e usa o perfil padrão da AWS:
   não é preciso fazer login nem definir `AWS_PROFILE`.

   ```bash
   scripts/publicar.sh medir
   ```

2. Crie um atalho. Ele vale só para aquela janela.

   ```bash
   lancar() { scripts/publicar.sh lancar "$@"; }
   ```

3. Liste os jogos do dia. O código de cada um (`g03-1`) é usado em todos os lançamentos.

   ```bash
   lancar mostrar 2027-01-02
   ```

`lancar` sem mais nada mostra todos os comandos.

## Durante os jogos

O placar segue a ordem mostrada na lista: primeiro o clube da esquerda.

| Aconteceu | Comando |
|---|---|
| Começou | `lancar ao-vivo g03-1 0x0` |
| Saiu gol | `lancar ao-vivo g03-1 1x0` |
| Terminou | `lancar encerrado g03-1 2x1` |
| Lancei errado | repita o comando com o valor certo |
| Lancei no jogo errado | `lancar apagar g03-1` (apaga também cartões, horário, sede e canal lançados) |

- **Leia a resposta.** Ela mostra o jogo antes e agora, com os nomes dos clubes.
- **Encerre todos os jogos.** Um jogo esquecido como `ao-vivo` aparece como "Placar desatualizado"
  três horas depois do início.
- **Só lance o que você confirmou** na transmissão ou no site da FPF. Sem informação, não lance: o
  site mostra "Sem placar ainda", que é a verdade.
- **Se faltar gente**, lance só os encerrados. É o que mais importa.
- O comando recusa placar de jogo que ainda não começou, porque quase sempre é código trocado.

## Fim do dia

1. Repita `lancar mostrar <dia>`. Nenhum jogo deve estar `ao vivo` ou `agendado`.
2. Confira os placares com o site da FPF.
3. Confira se o site está saudável. Em `manual`, `problemas` deve ser `[]`.

   ```bash
   curl -s https://copinha.mpbarbosa.com/api/health
   ```

## Desempate, ao fim de cada grupo

`lancar grupo 8` mostra a classificação e, em cada empate, o que falta informar.

- **Falta "cartões":** lance os cartões dos três jogos de cada clube empatado, pela súmula. Primeiro
  os vermelhos, depois os amarelos, sempre na ordem mandante x visitante:
  `lancar cartoes g08-1 0x1 2x3`.
- **Falta "sorteio":** a FPF sorteia em público. Lance os clubes na ordem sorteada, com os códigos
  que o próprio comando mostrou: `lancar sorteio 8 corinthians tirol`. Nunca lance uma ordem suposta.

## Mata-mata

Os 63 jogos vão de `mm-01` a `mm-63`, na numeração do regulamento. `lancar mostrar fase2` lista os da
2ª fase, com ou sem data; valem também `fase3`, `oitavas`, `quartas`, `semi` e `final`.

- **Quem avança é calculado.** O clube só ocupa a vaga quando a posição no grupo é certa. O comando
  recusa placar de jogo ainda sem os dois clubes: resolva antes o desempate ou o jogo anterior.
- **Lance o horário de cada jogo** assim que a FPF o publicar: `lancar horario mm-01 2027-01-12 15:00`.
  Sem ele, o ESPN só é consultado nos dias reservados à fase, e a cada 10 minutos até o jogo começar.
- **Sede e canal** seguem o mesmo caminho: `lancar sede mm-01 franca` e `lancar canal mm-01 cazetv`.
- **Empate pede os pênaltis:** `lancar encerrado mm-01 1x1 4x3`, na mesma ordem do placar.
- **Confira os empates do dia.** Em 2026 o ESPN omitiu os pênaltis de um jogo e registrou outros dois
  como vitória por um gol.
- **W.O. sem placar não leva ninguém adiante.** Se a FPF não informar o placar, consulte-a.

## Artilharia

Os gols por atleta vêm das súmulas da FPF, um PDF por jogo. **Começa desligada:** o endereço das
súmulas inclui o número da competição, que muda a cada ano e só aparece com as primeiras de 2027.

Para ligar, depois dos primeiros jogos:

1. No site da FPF, abra a súmula de um jogo da Copa São Paulo e copie o endereço do PDF. Em 2026 ele
   era `https://conteudo.fpf.org.br/sumulas/2026/4575/88.pdf`. A pasta é tudo antes de `/88.pdf`.
2. Confira a pasta: `npx tsx scripts/conferir-sumulas.ts <pasta> 1 10`. Os jogos listados têm de ser os
   da nossa tabela.
3. Escreva a pasta em `ENDERECO_DAS_SUMULAS`, no `sumula-store.ts`, e publique. A artilharia aparece no
   Início assim que a primeira súmula for lida, e as dos jogos anteriores entram em seguida.

Em `/api/health`:

| Sinal | O que fazer |
|---|---|
| `sumulas.erro` | A FPF não respondeu. O site tenta de novo sozinho e mantém a última lista |
| `sumulas.avisos` com "a súmula diz" | O resultado da súmula não é o do site. A súmula é o documento oficial: confira e lance o placar |
| `sumulas.avisos` com outro texto | A súmula daquele jogo foi recusada, e os gols dele não contam. Se forem muitas, o formato mudou |

A súmula pode sair horas depois do jogo: não aparecer ainda não é defeito. Ela não diz como o atleta é
conhecido, então mostramos o apelido, quando há um, ou os dois primeiros nomes.

## Mudanças da FPF

| Mudou | Comando |
|---|---|
| Horário | `lancar horario g08-1 2027-01-04 15:00` (de Brasília) |
| Sede | `lancar sede g08-1 franca` (códigos em `lancar sedes`) |
| Canal | `lancar canal g08-1 cazetv`; mais de um: `lancar canal g08-1 cazetv record` |
| Canal retirado, sem outro no lugar | `lancar canal g08-1 a-definir` |
| Adiado, sem nova data | `lancar adiado g08-1` |
| Remarcado | `lancar horario ...`; o jogo volta a "agendado" |
| W.O. | `lancar wo g08-1 3x0`; sem o placar, se a FPF não o informar |

Os códigos de canal são `paulistao` (YouTube), `cazetv`, `record` e `record-tv-aberta`. Canal fora
dessa lista e estádio fora das 32 sedes ainda pedem mudança no código.

## Se algo falhar

| Sintoma | O que fazer |
|---|---|
| "Your session has expired" | A janela está com outro perfil da AWS. Rode `unset AWS_PROFILE` e repita |
| "AccessDeniedException" | Faça o mesmo. Se continuar, confira no IAM se a política `copinha-publicar` está no usuário do perfil padrão e cita o servidor atual |
| O comando não respondeu | `lancar mostrar <jogo>` diz se ele foi gravado; repetir não faz mal |
| Lancei, mas o site não mudou | Espere 30 segundos e veja `problemas` em `/api/health` |
| "está ilegível" ou "Corrija" | O site segue no ar com o último estado bom. Não edite às pressas: veja abaixo |

Os dados ficam no servidor, em `/var/lib/copinha`, fora das versões do site:

- `manual.json`: os lançamentos em vigor.
- `historico.log`: todos os comandos gravados, com a hora. Se `manual.json` se perder, mova-o para
  outro nome e repita os comandos do histórico.

Cada comando é uma chamada do AWS SSM, cobrada em cerca de US$ 0,002.

O acesso vem da política `copinha-publicar`, que só permite rodar comandos no servidor da Copinha e ler o
resultado. Não use o usuário root da AWS para isso. Se o servidor mudar, atualize a política.
