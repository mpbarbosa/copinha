/**
 * Um processo serve a API e o site: Vite como middleware em desenvolvimento,
 * `dist/` estático em produção.
 */

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express, { type Request, type Response } from "express";

import { aplicarManual } from "@/manual-core";
import { ARQUIVO_MANUAL, criarLeitor } from "@/manual-store";
import { comTitulo, tituloDoDocumento } from "@/pagina-core";
import { resolverRota } from "@/route-core";
import { ACERVO } from "@/src/data/acervo";
import { CLUBES } from "@/src/data/clubes";
import { GRUPOS, PARTIDAS, TABELA_ATUALIZADA_EM } from "@/src/data/tabela";
import type { Envelope, Partida } from "@/src/types";

declare const __BUILD_SHA__: string | undefined;
declare const __BUILD_TIME__: string | undefined;

const sha = typeof __BUILD_SHA__ === "string" ? __BUILD_SHA__ : "dev";
const builtAt = typeof __BUILD_TIME__ === "string" ? __BUILD_TIME__ : null;
const emProducao = process.env.NODE_ENV === "production";
const porta = Number(process.env.PORT ?? 3000);
/** Em produção, `127.0.0.1`: só o nginx alcança o processo. */
const endereco = process.env.HOST ?? "0.0.0.0";

const lerLancamentos = criarLeitor(ARQUIVO_MANUAL);

const app = express();
app.disable("x-powered-by");

app.get("/api/health", (_req, res) => {
  const { manual, problemas } = lerLancamentos();
  res.set("Cache-Control", "no-store").json({
    status: "ok",
    servico: "copinha",
    sha,
    builtAt,
    uptime: process.uptime(),
    clubes: CLUBES.length,
    grupos: GRUPOS.length,
    partidas: PARTIDAS.length,
    manual: {
      lancamentos: Object.keys(manual.partidas).length,
      sorteios: Object.keys(manual.sorteios).length,
      atualizadoEm: manual.atualizadoEm,
      problemas,
    },
  });
});

app.get("/api/partidas", (_req, res) => {
  const { manual } = lerLancamentos();
  const lancado = Object.keys(manual.partidas).length > 0;
  const resposta: Envelope<Partida[]> = {
    source: lancado ? "lancamento-manual" : "tabela-fpf",
    note: lancado
      ? "Tabela da 1ª fase publicada pela FPF, com placares e mudanças lançados à mão."
      : "Tabela da 1ª fase publicada pela FPF. Ainda sem placares.",
    updatedAt: (lancado && manual.atualizadoEm) || TABELA_ATUALIZADA_EM,
    data: aplicarManual(PARTIDAS, manual),
  };
  // Guardar é permitido, mas sempre perguntando antes: o ETag responde 304.
  res.set("Cache-Control", "no-cache").json(resposta);
});

app.use("/api", (_req, res) => {
  res.status(404).json({ erro: "Rota inexistente." });
});

/** A página de uma rota, com o título dela e 404 quando o endereço não existe. */
const enviarPagina = (req: Request, res: Response, html: string) => {
  const rota = resolverRota(req.path, ACERVO);
  res
    .status(rota.secao === "nao-encontrada" ? 404 : 200)
    .type("html")
    .send(comTitulo(html, tituloDoDocumento(rota, ACERVO)));
};

const iniciar = async () => {
  const http = createServer(app);

  if (emProducao) {
    const dist = path.join(process.cwd(), "dist");
    const pagina = readFileSync(path.join(dist, "index.html"), "utf8");
    // Só os arquivos com hash no nome são públicos; `dist/` também guarda o servidor.
    app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y" }));
    app.use("/assets", (_req, res) => {
      res.sendStatus(404);
    });
    app.get("/favicon.svg", (_req, res) => {
      // `root`: num caminho absoluto, uma pasta oculta acima do projeto daria 404.
      res.sendFile("favicon.svg", { root: dist });
    });
    app.use((req, res) => enviarPagina(req, res, pagina));
  } else {
    const { createServer: criarVite } = await import("vite");
    const vite = await criarVite({
      server: { middlewareMode: true, hmr: { server: http } },
      // "custom": com "spa" o Vite responderia 200 a tudo, sem título nem 404.
      appType: "custom",
    });
    app.use(vite.middlewares);
    app.use(async (req, res) => {
      const modelo = readFileSync(path.join(process.cwd(), "index.html"), "utf8");
      // Caminho fixo: um endereço com escape inválido derrubaria o Vite.
      enviarPagina(req, res, await vite.transformIndexHtml("/", modelo));
    });
  }

  http.listen(porta, endereco, () => {
    console.log(`Copinha 2027 em http://localhost:${porta} (${sha})`);
  });
};

void iniciar();
