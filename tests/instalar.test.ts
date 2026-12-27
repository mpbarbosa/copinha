/**
 * Ensaia `scripts/servidor/instalar.sh` numa pasta temporária, com `systemctl` e
 * `journalctl` de mentira. O serviço, os pacotes e a volta à versão anterior são reais.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";

const SCRIPT = path.resolve("scripts/servidor/instalar.sh");
const commit = (letra: string) => letra.repeat(40);

let base = "";
let porta = 0;

const portaLivre = () =>
  new Promise<number>((resolver) => {
    const servidor = createServer().listen(0, "127.0.0.1", () => {
      const { port } = servidor.address() as AddressInfo;
      servidor.close(() => resolver(port));
    });
  });

const executavel = (nome: string, corpo: string) => {
  writeFileSync(path.join(base, "bin", nome), `#!/bin/bash\n${corpo}\n`);
  chmodSync(path.join(base, "bin", nome), 0o755);
};

const parar = () => {
  const pid = path.join(base, "pid");
  if (!existsSync(pid)) return;
  try {
    process.kill(Number(readFileSync(pid, "utf8")));
  } catch {
    // Uma versão quebrada já terminou sozinha.
  }
  rmSync(pid);
};

const servidorQueDiz = (sha: string) => `
  require("node:http").createServer((_, res) =>
    res.end(JSON.stringify({ status: "ok", servico: "copinha", sha: "${sha}" }))
  ).listen(${porta}, "127.0.0.1");`;

const empacotar = (nome: string, servidor: string) => {
  const pasta = path.join(base, "origem", nome);
  mkdirSync(path.join(pasta, "dist"), { recursive: true });
  writeFileSync(path.join(pasta, "dist/server.cjs"), servidor);
  writeFileSync(path.join(pasta, "dist/index.html"), "<title>Copinha</title>");
  const arquivo = path.join(base, `${nome}.tar.gz`);
  assert.equal(spawnSync("tar", ["-czf", arquivo, "-C", pasta, "dist"]).status, 0);
  return arquivo;
};

const instalar = (sha: string, pacote: string, sha256?: string) =>
  spawnSync(
    "bash",
    [
      SCRIPT,
      sha,
      sha256 ?? createHash("sha256").update(readFileSync(pacote)).digest("hex"),
      `file://${pacote}`,
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${path.join(base, "bin")}:${process.env.PATH}`,
        COPINHA_BASE: base,
        COPINHA_TENTATIVAS: "15",
        COPINHA_PAUSA: "0.1",
      },
    },
  );

const noAr = () => path.basename(readlinkSync(path.join(base, "atual")));
const respondendo = async () =>
  ((await (await fetch(`http://127.0.0.1:${porta}/api/health`)).json()) as { sha: string }).sha;

before(async () => {
  porta = await portaLivre();
});

beforeEach(() => {
  parar();
  if (base) rmSync(base, { recursive: true });
  base = mkdtempSync(path.join(tmpdir(), "copinha-"));
  mkdirSync(path.join(base, "bin"));
  mkdirSync(path.join(base, "versoes"));
  executavel("journalctl", "exit 0");
  executavel(
    "systemctl",
    `case "$1" in
      show) echo "NODE_ENV=production PORT=${porta}" ;;
      restart)
        if [[ -f ${base}/pid ]]; then
          kill "$(cat ${base}/pid)" 2>/dev/null
          while kill -0 "$(cat ${base}/pid)" 2>/dev/null; do sleep 0.05; done
        fi
        cd ${base}/atual || exit 1
        "${process.execPath}" dist/server.cjs > /dev/null 2>&1 &
        echo $! > ${base}/pid ;;
    esac`,
  );
});

after(() => {
  parar();
  rmSync(base, { recursive: true });
});

test("instala, troca de versão e guarda só as três mais recentes", async () => {
  for (const letra of ["a", "b", "c", "d"]) {
    const { status, stderr } = instalar(
      commit(letra),
      empacotar(letra, servidorQueDiz(letra.repeat(7))),
    );
    assert.equal(status, 0, stderr);
    assert.equal(noAr(), commit(letra));
    assert.equal(await respondendo(), letra.repeat(7));
  }
  assert.deepEqual(readdirSync(path.join(base, "versoes")).sort(), ["b", "c", "d"].map(commit));
});

test("versão que não sobe devolve a anterior ao ar", async () => {
  instalar(commit("a"), empacotar("a", servidorQueDiz("aaaaaaa")));
  const { status, stderr } = instalar(commit("b"), empacotar("b", "process.exit(1)"));
  assert.equal(status, 2, stderr);
  assert.equal(noAr(), commit("a"));
  assert.equal(await respondendo(), "aaaaaaa");
});

test("pacote que responde com outro commit não passa por novo", () => {
  instalar(commit("a"), empacotar("a", servidorQueDiz("aaaaaaa")));
  const { status } = instalar(commit("b"), empacotar("b", servidorQueDiz("ccccccc")));
  assert.equal(status, 2);
  assert.equal(noAr(), commit("a"));
});

test("pacote adulterado ou incompleto não toca no que está no ar", async () => {
  const bom = empacotar("a", servidorQueDiz("aaaaaaa"));
  instalar(commit("a"), bom);

  assert.equal(instalar(commit("b"), bom, "0".repeat(64)).status, 1);

  const vazio = path.join(base, "vazio.tar.gz");
  mkdirSync(path.join(base, "nada"));
  spawnSync("tar", ["-czf", vazio, "-C", path.join(base, "nada"), "."]);
  assert.equal(instalar(commit("b"), vazio).status, 1);

  assert.equal(noAr(), commit("a"));
  assert.equal(await respondendo(), "aaaaaaa");
  assert.deepEqual(readdirSync(path.join(base, "versoes")), [commit("a")]);
});

test("reinstalar a versão que está no ar funciona", async () => {
  const pacote = empacotar("a", servidorQueDiz("aaaaaaa"));
  instalar(commit("a"), pacote);
  assert.equal(instalar(commit("a"), pacote).status, 0);
  assert.equal(await respondendo(), "aaaaaaa");
});

test("primeira versão quebrada avisa que não há para onde voltar", () => {
  const { status, stderr } = instalar(commit("a"), empacotar("a", "process.exit(1)"));
  assert.equal(status, 1);
  assert.match(stderr, /Não há versão anterior/);
});
