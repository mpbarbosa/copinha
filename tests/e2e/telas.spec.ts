import { expect, test, type Page } from "@playwright/test";

const abrir = async (page: Page, caminho: string, instante = "2026-12-28T12:00:00-03:00") => {
  await page.clock.setFixedTime(new Date(instante));
  await page.goto(caminho);
};
const jogos = (page: Page) => page.locator('main a[href^="/partida/"]');
const titulo = (page: Page, nome: string) => page.getByRole("heading", { name: nome, exact: true });

test("Início: antes do torneio mostra a estreia; no dia, os jogos de hoje", async ({ page }) => {
  await abrir(page, "/");
  await expect(titulo(page, "Próximos jogos: sábado, 2 de janeiro")).toBeVisible();
  await expect(jogos(page)).toHaveCount(4);

  await abrir(page, "/", "2027-01-03T09:00:00-03:00");
  await expect(titulo(page, "Jogos de hoje")).toBeVisible();
  await expect(jogos(page)).toHaveCount(6);
  await page.getByRole("link", { name: "Ver todos os jogos do dia" }).click();
  await expect(page).toHaveURL("/jogos/2027-01-03");

  await abrir(page, "/", "2027-01-20T09:00:00-03:00");
  await expect(page.getByText("Não há próximos jogos publicados.")).toBeVisible();
});

test("Jogos: abre hoje, troca de dia e mantém o filtro", async ({ page }) => {
  await abrir(page, "/jogos", "2027-01-03T09:00:00-03:00");
  await expect(titulo(page, "domingo, 3 de janeiro")).toBeVisible();

  await page.getByLabel("Clube").fill("corinthians");
  await expect(jogos(page)).toHaveCount(1);
  await expect(jogos(page)).toContainText("11:00");

  const dias = page.getByRole("navigation", { name: "Dias" });
  await dias.getByRole("link", { name: "09/01" }).click();
  await expect(page).toHaveURL("/jogos/2027-01-09");
  await expect(dias.locator("[aria-current]")).toBeInViewport({ ratio: 1 });
  await expect(jogos(page)).toHaveCount(1);
  await expect(jogos(page)).toContainText("Record, TV aberta");

  await page.getByLabel("Cidade").selectOption("Franca");
  await expect(jogos(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(jogos(page)).not.toHaveCount(0);
});

test("Jogos: dia do torneio sem jogos publicados avisa", async ({ page }) => {
  await abrir(page, "/jogos/2027-01-25");
  await expect(page.getByText("Não há jogos publicados para este dia.")).toBeVisible();
  await expect(page.getByText("A FPF reserva a data para: final.")).toBeVisible();
  await page.getByRole("link", { name: "Ver a chave do mata-mata" }).click();
  await expect(titulo(page, "Mata-mata")).toBeVisible();
});

test("Grupos: busca, abre o grupo e chega à partida e ao clube", async ({ page }) => {
  await abrir(page, "/grupos");
  await expect(page.getByText("32 grupos")).toBeVisible();
  await page.getByLabel("Buscar por clube, cidade ou grupo").fill("sorocaba");
  await expect(page.getByText("1 grupo", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Grupo 8" }).click();
  await expect(titulo(page, "Grupo 8")).toBeVisible();
  await expect(jogos(page)).toHaveCount(6);

  await jogos(page).filter({ hasText: "Cerrado" }).filter({ hasText: "Corinthians" }).click();
  await expect(page).toHaveTitle("Corinthians x Cerrado · Copinha 2027");
  await expect(page.getByText("domingo, 3 de janeiro")).toBeVisible();
  await expect(jogos(page)).toHaveCount(5);
  await page.locator('main a[href="/clube/corinthians"]').click();
  await expect(titulo(page, "Corinthians")).toBeVisible();
});

test("Clubes: homônimos aparecem com o estado", async ({ page }) => {
  await abrir(page, "/clubes");
  await page.getByLabel("Buscar por nome ou estado (UF)").fill("botafogo");
  await expect(page.getByText("2 clubes")).toBeVisible();
  await page.getByRole("link", { name: "Botafogo SP" }).click();
  await expect(page).toHaveURL("/clube/botafogo-sp");
  const lista = page.getByRole("region", { name: "Jogos", exact: true });
  await expect(lista.locator('a[href^="/partida/"]')).toHaveCount(3);
});

test("Meu time: escolha vale no Início e nos Grupos e pode ser desfeita", async ({ page }) => {
  await abrir(page, "/clube/cruzeiro");
  const botao = page.getByRole("button", { name: "Meu time" });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-pressed", "true");

  await abrir(page, "/");
  await expect(titulo(page, "Meu time: Cruzeiro")).toBeVisible();
  await abrir(page, "/grupos");
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(/Grupo 31/);

  await abrir(page, "/clube/cruzeiro");
  await botao.click();
  await abrir(page, "/");
  await expect(page.getByRole("link", { name: "Escolher meu time" })).toBeVisible();
});

test("Partida: passada a hora, não se diz agendada", async ({ page }) => {
  await abrir(page, "/partida/g08-1", "2027-01-20T12:00:00-03:00");
  await expect(page.getByText("Sem placar ainda").first()).toBeVisible();
  await expect(page.getByText("Agendado")).toHaveCount(0);
});

test("Partida: o link leva título, texto e imagem para a prévia", async ({ page, request }) => {
  await abrir(page, "/partida/g08-1");
  const etiqueta = (nome: string) => page.locator(`meta[property="og:${nome}"]`).getAttribute("content");
  expect(await etiqueta("title")).toBe("Real Soccer x Tirol");
  expect(await etiqueta("description")).toContain("domingo, 3 de janeiro, 08:45 · Estádio Walter Ribeiro");
  const { origin, pathname, search } = new URL((await etiqueta("image"))!);
  expect(origin).toBe("https://copinha.mpbarbosa.com");
  const imagem = await request.get(pathname + search);
  expect([imagem.status(), imagem.headers()["content-type"]]).toEqual([200, "image/png"]);
  expect((await imagem.body()).length).toBeLessThan(300_000);

  expect((await request.get("/imagem/partida/mm-64.png")).status()).toBe(404);
  expect(await (await request.get("/grupo/8")).text()).not.toContain("og:image");
});

test("Jogos: a situação filtra a lista e desliga com outro toque", async ({ page }) => {
  await abrir(page, "/jogos/2027-01-02");
  await expect(jogos(page)).toHaveCount(4);
  const encerrados = page.getByRole("button", { name: "Encerrados 0 jogos" });
  await encerrados.click();
  await expect(encerrados).toHaveAttribute("aria-pressed", "true");
  await expect(jogos(page)).toHaveCount(0);
  await encerrados.click();
  await expect(jogos(page)).toHaveCount(4);
});
