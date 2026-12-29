import { expect, type APIRequestContext } from "@playwright/test";

import { proximaNaChave } from "@/chave-core";
import { CLUBES } from "@/src/data/clubes";
import type { Partida } from "@/src/types";
import { abrirComApi, simularApi, test, type Mudancas } from "./api";

const clube = (id: string) => ({ tipo: "clube", clube: id });

/** O Corinthians vence o grupo 8 e os seis jogos do mata-mata; as quartas, nos pênaltis. */
const montarTitulo = async (request: APIRequestContext) => {
  const { data } = (await (await request.get("/api/partidas")).json()) as { data: Partida[] };
  const doGrupo = (numero: number) => data.filter(({ grupo }) => grupo === numero);
  const clubes = (numero: number) => [
    ...new Set(
      doGrupo(numero).flatMap(({ mandante, visitante }) =>
        [mandante, visitante].flatMap((vaga) => (vaga.tipo === "clube" ? [vaga.clube] : [])),
      ),
    ),
  ];
  const mudancas: Mudancas = {};
  for (const { id, mandante, visitante } of doGrupo(8)) {
    const gols = [mandante, visitante].map((vaga) =>
      vaga.tipo === "clube" && vaga.clube === "corinthians" ? 2 : 0,
    );
    mudancas[id] = { situacao: "encerrado", gols };
  }
  const [segundo, primeiro] = clubes(7);
  const adversarios = [segundo!, primeiro!, ...[5, 1, 9, 17].map((numero) => clubes(numero)[0]!)];
  let id: string | null = "mm-08";
  for (const adversario of adversarios) {
    const empate = id === "mm-57";
    mudancas[id!] = {
      mandante: clube("corinthians"),
      visitante: clube(adversario),
      situacao: "encerrado",
      gols: empate ? [1, 1] : [3, 1],
      ...(empate && { penaltis: [5, 4] }),
      ...(id === "mm-63" && { inicio: "2027-01-25T18:00:00.000Z" }),
    };
    id = proximaNaChave(id!);
  }
  return { mudancas, final: mudancas["mm-63"]!, vice: CLUBES.find((item) => item.id === adversarios.at(-1))! };
};
const DEPOIS = new Date("2027-01-26T10:00:00-03:00");

test("antes da final, a tela espera e nenhuma faixa aparece", async ({ page, request }) => {
  const { final } = await montarTitulo(request);
  await simularApi(page, () => ({ "mm-63": { ...final, situacao: "ao-vivo" } }));
  await page.clock.setFixedTime(new Date("2027-01-25T16:30:00-03:00"));
  await abrirComApi(page, "/campeao");
  await expect(page.getByRole("heading", { level: 1, name: "Campeão" })).toBeVisible();
  await expect(page.getByText("O campeão aparece aqui assim que a final terminar.")).toBeVisible();
  for (const caminho of ["/", "/ao-vivo", "/mata-mata/final"]) {
    await abrirComApi(page, caminho);
    await expect(page.locator('main a[href="/campeao"]'), caminho).toHaveCount(0);
  }
});

test("empate sem os pênaltis não vira campeão", async ({ page, request }) => {
  const { final } = await montarTitulo(request);
  await simularApi(page, () => ({ "mm-63": { ...final, gols: [1, 1] } }));
  await page.clock.setFixedTime(DEPOIS);
  await abrirComApi(page, "/campeao");
  await expect(page.getByText(/ainda não recebemos quem ficou com o título/)).toBeVisible();
});

test("a faixa leva do início, do ao vivo, da chave e do clube à campanha", async ({ page, request }) => {
  const { mudancas, vice } = await montarTitulo(request);
  await simularApi(page, () => mudancas);
  await page.clock.setFixedTime(DEPOIS);
  for (const caminho of ["/", "/ao-vivo", "/mata-mata/final", "/clube/corinthians"]) {
    await abrirComApi(page, caminho);
    await expect(page.locator('main a[href="/campeao"]'), caminho).toHaveCount(1);
  }
  await page.getByRole("link", { name: "Corinthians campeão" }).click();

  await expect(page).toHaveURL("/campeao");
  await expect(page).toHaveTitle("Campeão · Copinha 2027");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Corinthians");
  await expect(page.getByRole("link", { name: `${vice.nome} (${vice.uf})` })).toBeVisible();
  const campanha = page.getByRole("region", { name: "A campanha" });
  await expect(campanha.locator("dd > span:first-child")).toHaveText(["9", "8", "1", "0", "22", "6"]);
  await expect(campanha).toContainText("1 com vitória nos pênaltis");
  const jogos = page.getByRole("region", { name: "Os jogos até a final" });
  await expect(jogos.getByRole("listitem")).toHaveCount(8);
  await expect(jogos.locator("a").last()).toHaveAttribute("href", "/partida/mm-61");
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBe(0);
});
