import { expect, test } from "@playwright/test";

import { projetar, RECORTES } from "@/mapa-core";
import { SEDES } from "@/src/data/sedes";

test("o toque no mapa mostra a sede e leva aos jogos dela", async ({ page }) => {
  await page.goto("/sedes");
  const mapa = page.locator("figure svg").first();
  await expect(mapa.locator("[data-sede]")).toHaveCount(32);
  await expect(page.locator("figure svg").nth(1).locator("[data-sede]")).toHaveCount(13);

  const { longitude, latitude } = SEDES.find(({ id }) => id === "presidente-prudente")!.posicao;
  const [x, y] = projetar(longitude, latitude, RECORTES.estado);
  const caixa = (await mapa.boundingBox())!;
  const unidade = caixa.width / 500;
  await mapa.click({ position: { x: x * unidade + 12, y: y * unidade + 12 } });

  await expect(mapa.locator("[data-ativa]")).toHaveText("Presidente Prudente");
  await expect(page.getByRole("status")).toContainText("Estádio Paulo Constantino");
  await page.getByRole("link", { name: "Jogos do grupo 6" }).click();
  await expect(page).toHaveURL("/sede/presidente-prudente");
  await expect(page.getByRole("heading", { level: 1, name: "Presidente Prudente" })).toBeVisible();
  await expect(page.locator('a[href^="/partida/g06-"]')).toHaveCount(6);
});

test("a lista de sedes funciona pelo teclado e acende o ponto no mapa", async ({ page }) => {
  await page.goto("/sedes");
  const sorocaba = page.getByRole("link", { name: /^Sorocaba/ });
  await sorocaba.focus();
  await expect(page.locator("figure svg").first().locator("[data-ativa]")).toHaveText("Sorocaba");
  await sorocaba.press("Enter");
  await expect(page).toHaveURL("/sede/sorocaba");
});

test("o mapa começa pela sede do meu time", async ({ page }) => {
  await page.goto("/clube/corinthians");
  await page.getByRole("button", { name: /meu time/i }).first().click();
  const grupo = await page.locator('a[href^="/grupo/"]').first().getAttribute("href");
  await page.goto("/sedes");
  await expect(
    page.getByRole("link", { name: `Jogos do grupo ${grupo!.split("/").pop()}`, exact: true }),
  ).toBeVisible();
});

test("sem a posição exata, avisa no mapa e não oferece o ponto no OpenStreetMap", async ({ page }) => {
  await page.goto("/sedes");
  await page.getByRole("link", { name: /^Cosmópolis/ }).focus();
  await expect(page.getByRole("status")).toContainText("posição aproximada");
  await page.goto("/sede/cosmopolis");
  await expect(page.getByRole("link", { name: "Mapa das sedes" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver no OpenStreetMap/ })).toHaveCount(0);
  await page.goto("/sede/sorocaba");
  await expect(page.getByRole("link", { name: /Ver no OpenStreetMap/ })).toBeVisible();
});
