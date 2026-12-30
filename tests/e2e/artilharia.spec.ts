import { expect, type Page } from "@playwright/test";

import { CLUBES } from "@/src/data/clubes";
import { test } from "./api";

const autor = (nome: string, clube: string, gols: number, penaltis = 0) => ({ nome, clube, gols, penaltis });
/** Nomes inventados, com um bem comprido. */
const LISTA = [
  autor("Fulano Exemplo", "santos", 6, 2),
  autor("Beltrano Teste", "corinthians", 6),
  autor("Muralha", "comercial-de-ribeirao-preto", 4),
  autor("Maximiliano Albuquerque", "votuporanguense", 4),
  ...CLUBES.slice(0, 40).map(({ id }, i) => autor(`Atleta Número ${i}`, id, 1)),
];

const simular = (page: Page, data: object[] | null) =>
  page.route("**/api/artilharia", (rota) =>
    data
      ? rota.fulfill({
          json: {
            source: "sumulas-fpf",
            note: "",
            updatedAt: data.length ? "2027-01-04T02:30:00.000Z" : null,
            data,
            jogos: { encerrados: 32, comSumula: data.length ? 30 : 0 },
          },
        })
      : rota.fulfill({ status: 502, body: "" }),
  );

test("desligada, a artilharia não aparece no início e a API responde vazia", async ({ page, request }) => {
  const resposta = await (await request.get("/api/artilharia")).json();
  expect([resposta.data, resposta.updatedAt, resposta.jogos.comSumula]).toEqual([[], null, 0]);
  expect((await (await request.get("/api/health")).json()).sumulas.ligado).toBe(false);
  const chegou = page.waitForResponse("**/api/artilharia");
  await page.goto("/");
  await (await chegou).finished();
  await expect(page.getByRole("heading", { name: "Meu time" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Artilharia" })).toHaveCount(0);
  await page.goto("/artilharia");
  await expect(page.getByRole("status")).toContainText("depois que a FPF publicar as súmulas");
});

test("o início mostra os cinco primeiros e leva à lista", async ({ page }) => {
  await simular(page, LISTA);
  await page.goto("/");
  const quadro = page.getByRole("region", { name: "Artilharia" });
  await expect(quadro.locator("tbody tr")).toHaveCount(5);
  await quadro.getByRole("link", { name: "Ver a lista completa" }).click();
  await expect(page).toHaveURL("/artilharia");
  await expect(page).toHaveTitle("Artilharia · Copinha 2027");
  await expect(page.getByText("Súmulas lidas: 30 de 32 jogos encerrados")).toBeVisible();
  await expect(page.getByText("Última súmula lida em")).toBeVisible();

  const linhas = page.locator("tbody tr");
  await expect(linhas).toHaveCount(30);
  await expect(linhas.nth(0)).toContainText("1º");
  await expect(linhas.nth(0)).toContainText("2 pên.");
  await expect(linhas.nth(1)).toContainText("1º");
  await expect(linhas.nth(2)).toContainText("3º");
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBe(0);

  await page.getByRole("button", { name: "Mostrar todos os 44 atletas" }).click();
  await expect(linhas).toHaveCount(44);
  await page.getByLabel("Buscar por atleta ou clube").fill("ribeirao");
  await expect(linhas).toHaveCount(1);
  // A busca não muda a posição de ninguém.
  await expect(linhas).toContainText("3º");
  await page.getByLabel("Buscar por atleta ou clube").fill("ninguem");
  await expect(page.getByText("Nenhum atleta encontrado.")).toBeVisible();
});

test("sem resposta do site, a tela diz que falhou", async ({ page }) => {
  await simular(page, null);
  await page.goto("/artilharia");
  await expect(page.getByRole("status")).toContainText("Não conseguimos buscar");
});
