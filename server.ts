/**
 * Um processo serve a API e o site: Vite como middleware em desenvolvimento,
 * `dist/` estático em produção.
 */

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express, { type Request, type Response } from "express";

import { etapaDe } from "@/agenda-core";
import { clubesConhecidos, montarArtilharia } from "@/artilharia-core";
import { marcarDesatualizadas } from "@/atualidade-core";
import { resolverChave, semVencedor, type ChaveResolvida } from "@/chave-core";
import { aplicarEspn, divergencias, type MemoriaEspn } from "@/espn-core";
import { ARQUIVO_ESPN, criarConsultor, ENDERECO_ESPN } from "@/espn-store";
import { ALTURA, descricaoDaPartida, imagemDaPartida, LARGURA } from "@/imagem-core";
import { criarDesenhista, versaoDaImagem } from "@/imagem-store";
import { aplicarManual } from "@/manual-core";
import { ARQUIVO_MANUAL, criarLeitor } from "@/manual-store";
import { comPrevia, comTitulo, nomeDaPartida, tituloDoDocumento } from "@/pagina-core";
import { resolverRota } from "@/route-core";
import { ACERVO } from "@/src/data/acervo";
import { CLUBES } from "@/src/data/clubes";
import { GRUPOS, TABELA_ATUALIZADA_EM } from "@/src/data/tabela";
import type { Manual, RespostaDaArtilharia, RespostaDePartidas } from "@/src/types";
import { ARQUIVO_DAS_SUMULAS, criarLeitorDeSumulas, ENDERECO_DAS_SUMULAS } from "@/sumula-store";

declare const __BUILD_SHA__: string | undefined;
declare const __BUILD_TIME__: string | undefined;

const sha = typeof __BUILD_SHA__ === "string" ? __BUILD_SHA__ : "dev";
const builtAt = typeof __BUILD_TIME__ === "string" ? __BUILD_TIME__ : null;
const emProducao = process.env.NODE_ENV === "production";
const porta = Number(process.env.PORT ?? 3000);
/** Em produção, `127.0.0.1`: só o nginx alcança o processo. */
const endereco = process.env.HOST ?? "0.0.0.0";

const lerLancamentos = criarLeitor(ARQUIVO_MANUAL);
const espn = criarConsultor({ arquivo: ARQUIVO_ESPN, endereco: ENDERECO_ESPN }, () =>
  resolvidas().partidas,
);

const sumulas = criarLeitorDeSumulas(
  { arquivo: ARQUIVO_DAS_SUMULAS, endereco: ENDERECO_DAS_SUMULAS },
  () => resolvidas().partidas,
);

let guardada: { memoria: MemoriaEspn; manual: Manual; chave: ChaveResolvida } | undefined;

/**
 * Tabela da FPF, placares do ESPN por cima e, por último, o que foi lançado à mão; no
 * mata-mata, os clubes que já têm vaga. Só refaz a conta quando uma das fontes muda.
 */
const resolvidas = (): ChaveResolvida => {
  const memoria = espn.memoria();
  const { manual } = lerLancamentos();
  if (guardada?.memoria !== memoria || guardada.manual !== manual) {
    const partidas = aplicarManual(aplicarEspn(ACERVO.partidas, memoria), manual);
    guardada = { memoria, manual, chave: resolverChave(partidas, GRUPOS, manual.sorteios) };
  }
  return guardada.chave;
};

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
    partidas: ACERVO.partidas.length,
    /** Mata-mata encerrado sem dizer quem passou: alguém precisa lançar os pênaltis. */
    semVencedor: semVencedor(resolvidas().partidas),
    manual: {
      lancamentos: Object.keys(manual.partidas).length,
      sorteios: Object.keys(manual.sorteios).length,
      atualizadoEm: manual.atualizadoEm,
      problemas,
      divergemDoEspn: divergencias(espn.memoria(), manual),
    },
    espn: espn.saude(),
    sumulas: sumulas.saude(),
  });
});

app.get("/api/partidas", (_req, res) => {
  const { manual } = lerLancamentos();
  const memoria = espn.memoria();
  const { mudouEm, placares } = memoria;
  const { partidas, provisorios } = resolvidas();
  const lancado = Object.keys(manual.partidas).length > 0;
  const doEspn = Object.keys(placares).length > 0;
  const acrescimos = [
    ...(doEspn ? ["placares do ESPN"] : []),
    ...(lancado ? ["mudanças lançadas à mão"] : []),
  ];
  const datas = [TABELA_ATUALIZADA_EM, doEspn && mudouEm, lancado && manual.atualizadoEm];
  const resposta: RespostaDePartidas = {
    source: lancado ? "lancamento-manual" : doEspn ? "espn" : "tabela-fpf",
    note: acrescimos.length
      ? `Tabela da 1ª fase e chave do regulamento da FPF, com ${acrescimos.join(" e ")}.`
      : "Tabela da 1ª fase e chave do regulamento da FPF. Ainda sem placares.",
    updatedAt: datas.filter((data) => typeof data === "string").sort().at(-1)!,
    data: marcarDesatualizadas(partidas, memoria, manual, new Date()),
    sorteios: manual.sorteios,
    provisorios,
  };
  // Guardar é permitido, mas sempre perguntando antes: o ETag responde 304.
  res.set("Cache-Control", "no-cache").json(resposta);
});

app.get("/api/artilharia", (_req, res) => {
  const memoria = sumulas.memoria();
  const encerrados = resolvidas().partidas.filter((partida) => etapaDe(partida) === "encerrados");
  const resposta: RespostaDaArtilharia = {
    source: "sumulas-fpf",
    note: "Gols registrados nas súmulas da FPF. Gols contra não contam.",
    updatedAt: memoria.mudouEm,
    data: clubesConhecidos(montarArtilharia(memoria), CLUBES),
    jogos: {
      encerrados: encerrados.length,
      comSumula: encerrados.filter(({ id }) => memoria.sumulas[id]).length,
    },
  };
  res.set("Cache-Control", "no-cache").json(resposta);
});

app.use("/api", (_req, res) => {
  res.status(404).json({ erro: "Rota inexistente." });
});

const desenhar = criarDesenhista(
  path.join(process.cwd(), emProducao ? "dist/imagem" : "node_modules"),
);

app.get("/imagem/partida/:arquivo", async (req, res) => {
  const { partidas } = resolvidas();
  const partida = partidas.find(({ id }) => `${id}.png` === req.params.arquivo);
  if (!partida) return void res.sendStatus(404);
  try {
    const png = await desenhar(partida.id, imagemDaPartida(partida, { ...ACERVO, partidas }));
    res.set("Cache-Control", "public, max-age=3600").type("png").send(png);
  } catch (erro) {
    // Sem imagem, a prévia fica só com o texto; o site segue.
    console.error("A imagem da partida falhou:", erro);
    res.sendStatus(503);
  }
});

/** A página de uma rota, com o título dela e 404 quando o endereço não existe. */
const enviarPagina = (req: Request, res: Response, html: string) => {
  const rota = resolverRota(req.path, ACERVO);
  // Com os clubes já classificados no título dos jogos do mata-mata.
  const acervo = { ...ACERVO, partidas: resolvidas().partidas };
  const partida = rota.secao === "partida" && acervo.partidas.find(({ id }) => id === rota.id);
  const pagina = comTitulo(html, tituloDoDocumento(rota, acervo));
  res
    .status(rota.secao === "nao-encontrada" ? 404 : 200)
    .type("html")
    .send(
      partida
        ? comPrevia(pagina, {
            titulo: nomeDaPartida(partida, acervo),
            descricao: descricaoDaPartida(partida, acervo),
            pagina: `/partida/${partida.id}`,
            // O endereço muda com o conteúdo: os aplicativos guardam a imagem por endereço.
            imagem: `/imagem/partida/${partida.id}.png?v=${versaoDaImagem(imagemDaPartida(partida, acervo))}`,
            largura: LARGURA,
            altura: ALTURA,
          })
        : pagina,
    );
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
    espn.iniciar();
    sumulas.iniciar();
  });
};

void iniciar();
