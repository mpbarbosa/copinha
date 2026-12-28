import { expect, test } from "@playwright/test";

test("a API traz os 255 jogos; as telas ainda mostram só os grupos", async ({ page, request }) => {
  const { data, provisorios } = await (await request.get("/api/partidas")).json();
  const chave = data.filter(({ fase }: { fase: string }) => fase !== "grupos");
  expect([data.length, chave.length, provisorios]).toEqual([255, 63, {}]);
  expect((await (await request.get("/api/health")).json()).semVencedor).toEqual([]);
  expect((await request.get("/partida/mm-01")).status()).toBe(404);

  // Um jogo da chave já com clubes, data e placar não vaza para as telas de hoje.
  await page.route("**/api/partidas", async (rota) => {
    const resposta = await rota.fetch();
    const corpo = await resposta.json();
    const { mandante, visitante } = corpo.data.find(({ id }: { id: string }) => id === "g08-2");
    corpo.data = corpo.data.map((partida: { id: string }) =>
      partida.id === "mm-01"
        ? { ...partida, mandante, visitante, situacao: "ao-vivo", gols: [7, 6], inicio: "2027-01-12T18:00:00.000Z" }
        : partida,
    );
    await rota.fulfill({ response: resposta, json: corpo });
  });
  await page.clock.setFixedTime(new Date("2027-01-12T15:30:00-03:00"));
  for (const endereco of ["/", "/ao-vivo", "/jogos", "/clube/corinthians"]) {
    const pronta = page.waitForResponse("**/api/partidas");
    await page.goto(endereco);
    await pronta;
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator('a[href^="/partida/mm-"]')).toHaveCount(0);
  }
});
