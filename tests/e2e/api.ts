import { test as base, type Page } from "@playwright/test";

const API = "**/api/partidas";

/** Atraso de cada resposta simulada, para achar testes que dependem da pressa do servidor. */
const ATRASO = Number(process.env.E2E_ATRASO ?? 0);

/** Pelo `id` da partida, o que muda em relação à resposta verdadeira. */
export type Mudancas = Record<string, object>;

/**
 * Ao fim de cada teste, espera as respostas simuladas em andamento. Sem isso, um teste que
 * termina antes da resposta falha às vezes, com "Response has been disposed".
 */
export const test = base.extend<{ esperarRespostas: void }>({
  esperarRespostas: [
    async ({ page }, usar) => {
      await usar();
      await page.unrouteAll({ behavior: "wait" });
    },
    { auto: true },
  ],
});

/** Responde a API com as mudanças pedidas a cada consulta; `null` simula o site fora do ar. */
export const simularApi = async (
  page: Page,
  mudar: () => Mudancas | null,
  resto: { sorteios?: Record<string, string[]>; provisorios?: object } = {},
) => {
  // Outra simulação no mesmo teste: a anterior termina antes de esta valer.
  await page.unrouteAll({ behavior: "wait" });
  await page.route(API, async (rota) => {
    const mudancas = mudar();
    if (!mudancas) return rota.fulfill({ status: 502, body: "" });
    const resposta = await rota.fetch();
    const corpo = await resposta.json();
    if (ATRASO) await new Promise((pronto) => setTimeout(pronto, ATRASO));
    corpo.data = corpo.data.map((partida: { id: string }) => ({ ...partida, ...mudancas[partida.id] }));
    await rota.fulfill({ response: resposta, json: { ...corpo, ...resto } });
  });
};

/**
 * Abre a página e espera a API responder. A tela já aparece antes, com a tabela embutida: quem
 * confere uma ausência sem esperar não confere nada.
 */
export const abrirComApi = async (page: Page, caminho: string) => {
  const resposta = page.waitForResponse(API);
  await page.goto(caminho);
  await (await resposta).finished();
};
