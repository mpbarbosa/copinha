import { expect, test } from "@playwright/test";

import pacote from "../../package.json" with { type: "json" };

const PAGINAS = [
  "/", "/ao-vivo", "/jogos", "/jogos/2027-01-03", "/grupos", "/grupo/8", "/mata-mata",
  "/mata-mata/final", "/partida/mm-01", "/partida/mm-63", "/jogos/2027-01-12",
  "/clubes", "/clube/comercial-de-ribeirao-preto", "/partida/g13-1", "/sedes", "/campeao", "/artilharia", "/sede/sorocaba", "/nada",
];

test("o menu leva às sete seções e o botão voltar desfaz", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Principal" });
  for (const nome of ["Ao vivo", "Jogos", "Grupos", "Mata-mata", "Clubes", "Sedes"]) {
    const aba = menu.getByRole("link", { name: nome });
    await aba.click();
    await expect(page.getByRole("heading", { level: 1, name: nome })).toBeVisible();
    await expect(aba).toHaveAttribute("aria-current", "page");
    await expect(aba).toBeInViewport({ ratio: 1 });
    await expect(page).toHaveTitle(`${nome} · Copinha 2027`);
    await expect(page.locator("#conteudo")).toBeFocused();
  }
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Clubes" })).toBeVisible();
});

test("o tema escolhido sobrevive ao recarregar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
  await page.getByRole("button", { name: "Usar tema escuro" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(10, 12, 12)");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "escuro");
  await expect(page.getByRole("button", { name: "Usar tema claro" })).toBeVisible();
});

test("endereço inexistente responde 404 com caminho de volta", async ({ page }) => {
  for (const caminho of ["/nada", "/clube/nenhum", "/clube/%"]) {
    expect((await page.request.get(caminho)).status(), caminho).toBe(404);
  }
  await page.goto("/nada");
  await page.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(page).toHaveURL("/");
});

test("o servidor já entrega o título de cada página", async ({ request }) => {
  const html = await (await request.get("/clube/santos")).text();
  expect(html).toContain("<title>Santos · Copinha 2027</title>");
});

test("o ícone do site é servido", async ({ request }) => {
  const resposta = await request.get("/favicon.svg");
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()["content-type"]).toContain("image/svg+xml");
});

test("o rodapé diz a mesma versão que o servidor", async ({ page }) => {
  const { sha, builtAt } = await (await page.request.get("/api/health")).json();
  await page.goto("/");
  const rodape = page.getByRole("contentinfo");
  await expect(rodape).toContainText(`Versão ${pacote.version} · commit ${sha} · gerado em`);
  await expect(rodape.locator("time")).toHaveAttribute("datetime", builtAt);
});

test("nenhuma página estoura a largura, tem alvo pequeno ou registra erro", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  page.on("requestfailed", (pedido) => {
    // Trocar de página cancela a consulta em andamento; isso não é defeito.
    if (pedido.failure()?.errorText !== "net::ERR_ABORTED") erros.push(pedido.url());
  });
  for (const caminho of PAGINAS) {
    await page.goto(caminho);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra, caminho).toBe(0);
    const pequenos = await page.evaluate(() =>
      [...document.querySelectorAll("a, button, input, select")]
        .filter((alvo) => alvo.checkVisibility() && !alvo.classList.contains("sr-only"))
        .filter((alvo) => alvo.getBoundingClientRect().height < 44)
        .map((alvo) => alvo.textContent),
    );
    expect(pequenos, caminho).toEqual([]);
  }
  expect(erros).toEqual([]);
});

test("as fontes são servidas pelo próprio site", async ({ page }) => {
  const externos: string[] = [];
  page.on("request", (pedido) => {
    if (new URL(pedido.url()).hostname !== "127.0.0.1") externos.push(pedido.url());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("16px Anton"))).toBe(true);
  expect(externos).toEqual([]);
});
