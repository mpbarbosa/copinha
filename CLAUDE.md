# CLAUDE.md

Site da Copa São Paulo de Futebol Júnior 2027. React 19, Vite, Tailwind v4 e Express, em TypeScript.
Leia `docs/plano-desenvolvimento.md` (escopo, etapas, decisões) e `CONTEXT.md` (vocabulário).

## Comandos

- `npm run dev`: servidor e site na porta 3000 (`PORT` altera)
- `npm run lint`: tipos; não há ESLint
- `npm run test:unit`: todos os `tests/*.test.ts`
- `npm run build` e `npm start`: pacote de produção
- `npm run test:e2e`: navegador, contra o pacote de produção (rode o build antes). `E2E_CHANNEL=chrome` usa o Chrome instalado
- `scripts/publicar.sh`: publicação pelo AWS SSM; rode sem argumentos para ver as ações. Só com pedido do usuário
- `npm run lancar`: placar à mão, em `data/manual.json`. Em produção, `scripts/publicar.sh lancar`; ver `docs/operacao.md`
- Use Node 22 (`nvm use`)

## Estrutura

- `*-core.ts`, na raiz: lógica pura, sem rede, disco ou relógio. O instante atual entra por parâmetro.
- `server.ts`: rotas e todo acesso externo.
- `scripts/servidor/`: o que roda no servidor de produção, como root. O servidor é dividido com outros sites.
- `src/types.ts`: formatos compartilhados. Comece por aqui.
- `src/data/tabela-fpf.json`: gerado por `scripts/extrair-tabela.py`; não edite à mão.
- `src/data/mapa-sp.json`: gerado por `scripts/extrair-mapa.py`; não edite à mão.
- `src/data/clubes.ts`, `sedes.ts` e `apelidos-espn.ts`: mantidos à mão.
- Ordem das fontes: tabela da FPF, ESPN por cima, lançamento manual por último. `COPINHA_ESPN_URL=""` desliga o ESPN.
- Artilharia: súmulas da FPF, desligada enquanto `COPINHA_SUMULAS_URL` estiver vazia; ver `docs/operacao.md`.

## Regras

- Textos, nomes de domínio e documentação em português.
- Referências: composição visual de `../agora_na_copa_2026`, arquitetura de `../portal_brasileirao`.
  Se divergirem, o visual segue o primeiro e o código segue o segundo.
- Horários guardados em UTC; dias calculados em `America/Sao_Paulo`.
- Não invente dado ausente: desempate sem cartões fica pendente, e não mostramos minuto de jogo.
- Súmula de verdade e nome de atleta não entram no repositório: os testes usam `tests/sumula-ficticia.ts`.
- Sem perfil, foto ou data de nascimento de atletas; muitos são menores de idade.
- O `id` de clube faz parte da URL e não muda depois de publicado.
