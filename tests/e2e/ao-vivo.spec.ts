import { expect, type Page } from "@playwright/test";

import { abrirComApi, simularApi, test } from "./api";

const AGORA = new Date("2027-01-03T11:30:00-03:00");

const secao = (page: Page, nome: string) => page.getByRole("region", { name: nome });
const jogo = (id: string) => `a[href="/partida/${id}"]`;

test("Ao vivo: separa em andamento, a seguir e encerrados", async ({ page }) => {
  await simularApi(page, () => ({
    "g08-1": { situacao: "encerrado", gols: [2, 1] },
    "g08-2": { situacao: "ao-vivo", gols: [1, 0] },
  }));
  await page.clock.setFixedTime(AGORA);
  await abrirComApi(page, "/ao-vivo");
  await expect(secao(page, "Em andamento").locator(jogo("g08-2"))).toContainText("1 × 0");
  await expect(secao(page, "Encerrados hoje").locator(jogo("g08-1"))).toContainText("2 × 1");
  await expect(secao(page, "A seguir").locator('a[href^="/partida/"]')).toHaveCount(6);
  await expect(secao(page, "Sem placar ainda")).toBeVisible();
  await expect(page.getByText("desatualizado")).toHaveCount(0);
});

test("Ao vivo: antes do torneio, mostra a estreia", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00-03:00"));
  await abrirComApi(page, "/ao-vivo");
  await expect(page.getByText("Nenhum jogo ao vivo agora.")).toBeVisible();
  await expect(secao(page, "A seguir: sábado, 2 de janeiro").locator('a[href^="/partida/"]')).toHaveCount(4);
});

test("placar que o servidor não confirma deixa de dizer ao vivo", async ({ page }) => {
  await simularApi(page, () => ({
    "g08-2": { situacao: "ao-vivo", gols: [1, 0], desatualizada: { desde: "2027-01-03T14:12:00.000Z" } },
  }));
  await page.clock.setFixedTime(AGORA);
  for (const caminho of ["/ao-vivo", "/partida/g08-2"]) {
    await abrirComApi(page, caminho);
    await expect(page.getByRole("status")).toContainText("última confirmação foi às 11:12");
    await expect(page.locator("main")).toContainText("1 × 0");
    await expect(page.locator("main").getByText("Ao vivo", { exact: true })).toHaveCount(
      caminho === "/ao-vivo" ? 1 : 0, // só o título da tela
    );
  }
});

test("sem contato com o site, avisa; quando volta, o aviso some", async ({ page }) => {
  let noAr = true;
  await simularApi(page, () => (noAr ? { "g08-2": { situacao: "ao-vivo", gols: [1, 0] } } : null));
  await page.clock.install({ time: AGORA });
  await abrirComApi(page, "/ao-vivo");
  const cartao = page.locator("main").locator(jogo("g08-2"));
  await expect(cartao).toContainText("Ao vivo");

  noAr = false;
  await page.clock.runFor(60_000);
  await expect(cartao).toContainText("Ao vivo");
  for (let i = 0; i < 6; i++) await page.clock.runFor(30_000);
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(page.getByRole("status")).toContainText("Sem contato com o site. Placares recebidos às 11:3");
  await expect(cartao).toContainText("Placar desatualizado");
  await expect(cartao).toContainText("1 × 0");

  noAr = true;
  await page.clock.runFor(31_000);
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(cartao).toContainText("Ao vivo");
});

test("o jogo tocado no seletor vai para o placar grande", async ({ page }) => {
  await simularApi(page, () => ({
    "g08-1": { situacao: "encerrado", gols: [2, 1] },
    "g08-2": { situacao: "ao-vivo", gols: [1, 0] },
  }));
  await page.clock.setFixedTime(AGORA);
  await abrirComApi(page, "/ao-vivo");
  const seletor = page.getByRole("group", { name: "Jogo em destaque" });
  await expect(seletor.locator('[aria-pressed="true"]')).toHaveAccessibleName("Corinthians x Cerrado");
  await expect(page.locator('main a[href="/clube/corinthians"]')).toBeVisible();
  await seletor.getByRole("button", { name: "Real Soccer x Tirol" }).click();
  await expect(page.locator('main a[href="/clube/real-soccer"]')).toBeVisible();
  await expect(page.locator('main a[href="/clube/corinthians"]')).toHaveCount(0);
});
