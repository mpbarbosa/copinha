import { expect, test, type Page } from "@playwright/test";

/** Troca a resposta da API: cada chamada devolve o jogo com o que `mudar` disser. */
const comLancamento = async (page: Page, mudar: () => object) => {
  await page.route("**/api/partidas", async (rota) => {
    const resposta = await rota.fetch();
    const corpo = await resposta.json();
    corpo.data = corpo.data.map((partida: { id: string }) =>
      partida.id === "g08-1" ? { ...partida, ...mudar() } : partida,
    );
    await rota.fulfill({ response: resposta, json: corpo });
  });
};

test("o placar lançado chega às telas sem recarregar", async ({ page }) => {
  let jogo: object = { situacao: "ao-vivo", gols: [1, 0] };
  await comLancamento(page, () => jogo);
  await page.clock.install({ time: new Date("2027-01-12T12:00:00-03:00") });

  await page.goto("/grupo/8");
  const cartao = page.locator('main a[href="/partida/g08-1"]');
  await expect(cartao).toContainText("1 × 0");
  await expect(cartao).toContainText("Ao vivo");

  jogo = { situacao: "encerrado", gols: [2, 1] };
  await page.clock.runFor(31_000);
  await expect(cartao).toContainText("2 × 1");
  await expect(cartao).toContainText("Encerrado");

  await cartao.click();
  await expect(page.locator("main")).toContainText("2 × 1");
});

test("com a API fora do ar, a agenda continua", async ({ page }) => {
  await page.route("**/api/partidas", (rota) => rota.abort());
  await page.goto("/grupo/8");
  await expect(page.locator('main a[href^="/partida/"]')).toHaveCount(6);
});
