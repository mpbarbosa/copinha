import { expect, type Page } from "@playwright/test";

import { abrirComApi, simularApi, test, type Mudancas } from "./api";

const clube = (id: string) => ({ tipo: "clube", clube: id });

/** Responde com a chave alterada, como se os resultados já tivessem chegado. */
const abrir = async (
  page: Page,
  caminho: string,
  mudancas: Mudancas = {},
  provisorios: object = {},
) => {
  await simularApi(page, () => mudancas, { provisorios });
  await page.clock.setFixedTime(new Date("2027-01-12T15:30:00-03:00"));
  await abrirComApi(page, caminho);
};
const confronto = (page: Page, numero: string) => page.locator(`main a[href="/partida/mm-${numero}"]`);
const atual = (page: Page) =>
  page.getByRole("navigation", { name: "Partes da chave" }).locator("[aria-current]");

const PENALTIS = {
  "mm-01": {
    mandante: clube("santos"),
    visitante: clube("avai"),
    situacao: "encerrado",
    gols: [1, 1],
    penaltis: [4, 5],
  },
  "mm-02": {
    mandante: clube("corinthians"),
    visitante: clube("comercial-de-ribeirao-preto"),
    situacao: "ao-vivo",
    gols: [2, 0],
    inicio: "2027-01-12T18:00:00.000Z",
    sede: "franca",
  },
  "mm-33": { mandante: clube("avai") },
};

test("a API traz os 255 jogos e cada um do mata-mata tem página", async ({ request }) => {
  const { data, provisorios } = await (await request.get("/api/partidas")).json();
  expect([data.length, provisorios]).toEqual([255, {}]);
  expect((await (await request.get("/api/health")).json()).semVencedor).toEqual([]);
  expect((await request.get("/partida/mm-64")).status()).toBe(404);
  const html = await (await request.get("/partida/mm-01")).text();
  expect(html).toContain("<title>1º do grupo 1 x 2º do grupo 2 · Copinha 2027</title>");
});

test("cada setor mostra 4, 2 e 1 jogos, e a fase final também", async ({ page }) => {
  await abrir(page, "/mata-mata");
  await expect(atual(page)).toHaveText("Grupos 1 a 4");
  const listas = page.locator("main ol");
  for (const [vista, primeiro, ultimo] of [["Grupos 29 a 32", "29", "56"], ["Fase final", "57", "63"]] as const) {
    await page.getByRole("link", { name: vista }).click();
    await expect(atual(page)).toHaveText(vista);
    await expect(atual(page)).toBeInViewport({ ratio: 1 });
    for (const [coluna, total] of [4, 2, 1].entries())
      await expect(listas.nth(coluna).locator("a")).toHaveCount(total);
    await expect(confronto(page, primeiro)).toBeVisible();
    await expect(confronto(page, ultimo)).toBeVisible();
  }
  await expect(page).toHaveURL("/mata-mata/final");
  await expect(page).toHaveTitle("Mata-mata: fase final · Copinha 2027");
});

test("pênaltis decidem quem avança, e a vaga aberta diz quem a disputa", async ({ page }) => {
  await abrir(page, "/mata-mata/1", PENALTIS);
  await expect(confronto(page, "01")).toContainText("Avançou");
  await expect(confronto(page, "01").getByText("Avançou")).toHaveCount(1);
  await expect(confronto(page, "01")).toContainText(/1\s*\(4 nos pênaltis\)/);
  await expect(confronto(page, "02")).toContainText("Ao vivo");
  await expect(confronto(page, "02")).not.toContainText("Avançou");
  await expect(confronto(page, "33")).toContainText("Avaí");
  await expect(confronto(page, "33")).toContainText("Corinthians ou Comercial de Ribeirão Preto");

  await confronto(page, "01").click();
  await expect(page).toHaveTitle("Santos x Avaí · Copinha 2027");
  await expect(page.getByText("pênaltis 4 × 5")).toBeVisible();
  await expect(page.getByRole("link", { name: "Classificação do grupo 2" })).toBeVisible();
  await confronto(page, "33").click();
  await expect(page.getByRole("heading", { name: "De onde vêm os clubes" })).toBeVisible();
  await expect(confronto(page, "01")).toBeVisible();
  await expect(confronto(page, "02")).toBeVisible();
  await page.getByRole("link", { name: "3ª fase, partida 33", exact: true }).click();
  await expect(page).toHaveURL("/mata-mata/1");
});

test("nome comprido não encosta no placar com pênaltis", async ({ page }) => {
  const comprido = { mandante: clube("votuporanguense"), visitante: clube("votuporanguense") };
  await abrir(page, "/partida/mm-33", { "mm-01": { ...PENALTIS["mm-01"], ...comprido, gols: [10, 10], penaltis: [12, 11] } });
  const nomes = confronto(page, "01").getByText("Votuporanguense", { exact: true });
  await expect(nomes).toHaveCount(2);
  // Mede o texto, que pode vazar da caixa dele.
  const caixa = (alvo: ReturnType<Page["locator"]>) =>
    alvo.evaluate((elemento) => {
      const faixa = document.createRange();
      faixa.selectNodeContents(elemento);
      const { left, right } = faixa.getBoundingClientRect();
      return { left, right };
    });
  const placar = await caixa(confronto(page, "01").getByText("pênaltis"));
  expect((await caixa(nomes.first())).right).toBeLessThanOrEqual(placar.left);
  expect((await caixa(nomes.last())).left).toBeGreaterThanOrEqual(placar.right);
});

test("o clube provisório é dito provisório, na chave e no jogo", async ({ page }) => {
  await abrir(page, "/mata-mata/1", {}, { "mm-01": { mandante: "comercial-de-ribeirao-preto" } });
  await expect(confronto(page, "01")).toContainText("1º do grupo 1, provisório");
  await expect(page.getByText(/Clube provisório é quem ocuparia a vaga/)).toBeVisible();
  const sobra = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await sobra()).toBe(0);
  await confronto(page, "01").click();
  await expect(page.getByText("Hoje seria Comercial de Ribeirão Preto (provisório)")).toBeVisible();
  await expect(page).toHaveTitle("1º do grupo 1 x 2º do grupo 2 · Copinha 2027");
  expect(await sobra()).toBe(0);
});

test("os jogos do mata-mata aparecem nas outras telas", async ({ page }) => {
  await abrir(page, "/ao-vivo", PENALTIS);
  await expect(confronto(page, "02")).toContainText("2ª fase, partida 2");
  for (const [caminho, numero] of [["/", "02"], ["/jogos", "02"], ["/clube/avai", "33"], ["/clube/avai", "01"]] as const) {
    await abrirComApi(page, caminho);
    // Na página do clube, o jogo também aparece no caminho até a final, mais abaixo.
    await expect(confronto(page, numero).first(), caminho).toContainText(`fase, partida ${Number(numero)}`);
  }
});

test("a chave abre no setor do meu time e, com as quartas definidas, na fase final", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("copinha:meu-time", "cruzeiro"));
  await abrir(page, "/mata-mata");
  await expect(atual(page)).toHaveText("Grupos 29 a 32");

  const definida = { mandante: clube("santos"), visitante: clube("avai") };
  await abrir(page, "/mata-mata", { "mm-57": definida, "mm-58": definida, "mm-59": definida, "mm-60": definida });
  await expect(atual(page)).toHaveText("Fase final");
});

test("Clube: o caminho até a final acompanha a chave", async ({ page }) => {
  const caminho = page.getByRole("region", { name: "Caminho até a final" });
  await abrir(page, "/clube/votuporanguense", {}, { "mm-01": { mandante: "votuporanguense" } });
  await expect(caminho.getByRole("listitem")).toHaveCount(6);
  const primeira = caminho.getByRole("listitem").first();
  await expect(primeira.getByRole("link")).toHaveCount(2);
  await expect(primeira).toContainText("Se for 1º do grupo, a posição de hoje");
  await expect(primeira).toContainText("Se for 2º do grupo1º do grupo 2");
  await expect(caminho).toContainText("Quem vier dos grupos 17 a 32");

  const naChave = {
    ...PENALTIS,
    "mm-01": { ...PENALTIS["mm-01"], penaltis: [5, 4] },
    "mm-33": { mandante: clube("santos") },
  };
  await abrir(page, "/clube/santos", naChave);
  await expect(caminho.getByRole("listitem")).toHaveCount(5);
  await expect(caminho).toContainText("Corinthians (SP) ou Comercial de Ribeirão Preto (SP)");
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBe(0);
  await caminho.getByRole("link").first().click();
  await expect(page).toHaveURL("/partida/mm-33");

  await abrir(page, "/clube/avai", naChave);
  await expect(caminho).toContainText("Eliminado na 2ª fase.");
  await expect(caminho.getByRole("link")).toHaveCount(0);
});
