import { expect, type Page } from "@playwright/test";

import { abrirComApi, simularApi, test, type Mudancas } from "./api";

const fim = (a: number, b: number, cartoes?: object) => ({ situacao: "encerrado", gols: [a, b], ...(cartoes && { cartoes }) });

const abrir = async (page: Page, mudancas: Mudancas, sorteios: Record<string, string[]> = {}) => {
  await simularApi(page, () => mudancas, { sorteios });
  await page.clock.setFixedTime(new Date("2027-01-09T23:00:00-03:00"));
  await abrirComApi(page, "/grupo/8");
};
const linhas = (page: Page) => page.locator("tbody tr");
const seis = (cartoes?: object): Mudancas =>
  Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`g08-${n}`, fim(0, 0, cartoes)]));

test("antes dos jogos, a tabela não inventa posições", async ({ page }) => {
  await abrir(page, {});
  await expect(linhas(page)).toHaveCount(4);
  await expect(linhas(page).locator("td:first-child")).toHaveText(["–", "–", "–", "–"]);
  await expect(page.locator("tbody").getByText(/Classificado|Eliminado|pendente/)).toHaveCount(0);
});

test("soma os jogos encerrados e deixa o que está em andamento de fora", async ({ page }) => {
  // Real Soccer 2 x 1 Tirol; Corinthians 3 x 0 Cerrado, ainda em campo.
  await abrir(page, { "g08-1": fim(2, 1), "g08-2": { situacao: "ao-vivo", gols: [3, 0] } });
  await expect(linhas(page).first()).toContainText("Real Soccer");
  await expect(linhas(page).last()).toContainText("Tirol");
  await expect(linhas(page).last()).toContainText("−1");
  await expect(page.getByText("Jogos em andamento só entram na conta quando terminam.")).toBeVisible();
});

test("empate em tudo espera os cartões, depois o sorteio", async ({ page }) => {
  await abrir(page, seis());
  await expect(page.getByText("Desempate pendente")).toHaveCount(4);
  await expect(page.getByText(/Real Soccer, Tirol, Corinthians e Cerrado depende dos cartões/)).toBeVisible();

  const cartoes = { vermelhos: [0, 0], amarelos: [0, 0] };
  await abrir(page, seis(cartoes));
  await expect(page.getByText(/depende de sorteio da FPF/)).toBeVisible();

  await abrir(page, seis(cartoes), { 8: ["cerrado", "tirol", "corinthians", "real-soccer"] });
  await expect(linhas(page).locator("td:first-child")).toHaveText(["1º", "2º", "3º", "4º"]);
  await expect(linhas(page).nth(0)).toContainText(/Cerrado.*Classificado/);
  await expect(linhas(page).nth(2)).toContainText(/Corinthians.*Eliminado/);
});

test("no celular, as outras colunas abrem ao toque sem alargar a página", async ({ page }, info) => {
  await abrir(page, { "g08-1": fim(2, 1) });
  const empates = page.getByRole("columnheader", { name: "E", exact: true });
  const botao = page.getByRole("button", { name: "Mostrar todas as colunas" });
  if (info.project.name === "desktop") {
    await expect(empates).toBeVisible();
    await expect(botao).toBeHidden();
    return;
  }
  await expect(empates).toBeHidden();
  await botao.click();
  await expect(empates).toBeVisible();
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBe(0);
});

test("grupo decidido aparece nos Grupos e nos Clubes", async ({ page }) => {
  const cartoes = { vermelhos: [0, 0], amarelos: [0, 0] };
  await abrir(page, seis(cartoes), { 8: ["cerrado", "tirol", "corinthians", "real-soccer"] });
  await abrirComApi(page, "/grupos");
  await page.getByLabel("Buscar por clube, cidade ou grupo").fill("sorocaba");
  await expect(linhas(page).nth(0)).toContainText(/Classificado.*Cerrado/);
  await expect(linhas(page).nth(2)).toContainText(/Eliminado.*Corinthians/);
  await expect(page.getByRole("link", { name: "Grupo 8" })).toContainText("Encerrado");

  await abrirComApi(page, "/clubes");
  await page.getByLabel("Buscar por nome ou estado (UF)").fill("corinthians");
  await expect(page.locator('main a[href="/clube/corinthians"]')).toContainText("Eliminado na fase de grupos");
});
