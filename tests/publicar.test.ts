/**
 * Ensaia `scripts/publicar.sh versao` num repositório temporário, com `aws`, `gh` e `curl` de
 * mentira: nada sai desta máquina. O git, o jq e o próprio script são reais.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";

const base = mkdtempSync(path.join(tmpdir(), "publicar-"));
const projeto = path.join(base, "projeto");
const noAr = path.join(base, "no-ar");
const enviados = path.join(base, "enviados");
const ambiente = {
  ...process.env,
  PATH: `${path.join(base, "bin")}:${process.env.PATH}`,
  COPINHA_SITE: "https://copinha.test",
  COPINHA_SERVIDOR: "i-0",
  // O git desta máquina não interfere no ensaio.
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_SYSTEM: "/dev/null",
};

const git = (...argumentos: string[]): string => {
  const { status, stdout, stderr } = spawnSync(
    "git",
    ["-C", projeto, "-c", "user.name=Teste", "-c", "user.email=teste@exemplo.test", ...argumentos],
    { encoding: "utf8", env: ambiente },
  );
  assert.equal(status, 0, stderr);
  return stdout.trim();
};
const executavel = (nome: string, corpo: string) => {
  writeFileSync(path.join(base, "bin", nome), `#!/bin/bash\n${corpo}\n`);
  chmodSync(path.join(base, "bin", nome), 0o755);
};

let antiga = "";
let media = "";
let nova = "";

before(() => {
  mkdirSync(path.join(base, "bin"));
  mkdirSync(projeto);
  cpSync("scripts", path.join(projeto, "scripts"), { recursive: true });
  git("init", "-q", "-b", "main");
  git("add", ".");
  const versao = (nome: string) => {
    git("commit", "-q", "--allow-empty", "-m", nome);
    return git("rev-parse", "HEAD");
  };
  antiga = versao("Primeira versão");
  media = versao("Imagem de compartilhamento");
  nova = versao("Escudos novos");
  git("init", "-q", "--bare", path.join(base, "origem.git"));
  git("remote", "add", "origin", path.join(base, "origem.git"));
  git("push", "-q", "origin", "main");

  executavel("sleep", "exit 0");
  executavel("curl", `[[ -s ${noAr} ]] && printf '{"sha":"%s"}' "$(cat ${noAr})" || exit 7`);
  executavel("gh", `echo '{"digest":"sha256:${"0".repeat(64)}","browser_download_url":"x"}'`);
  // "Instala" a versão pedida: é ela que o site passa a servir.
  executavel(
    "aws",
    `case "$2" in
      send-command) echo "$ALVO" >> ${enviados}; echo "\${ALVO:0:7}" > ${noAr}; echo comando ;;
      get-command-invocation) echo '{"Status":"Success"}' ;;
    esac`,
  );
});
beforeEach(() => rmSync(enviados, { force: true }));
after(() => rmSync(base, { recursive: true }));

const instalados = () => (existsSync(enviados) ? readFileSync(enviados, "utf8").trim().split("\n") : []);
const publicar = (atual: string, alvo: string, ...argumentos: string[]) => {
  writeFileSync(noAr, atual.slice(0, 7));
  return spawnSync("bash", [path.join(projeto, "scripts/publicar.sh"), "versao", ...argumentos], {
    encoding: "utf8",
    input: "sim\n",
    env: { ...ambiente, ALVO: alvo },
  });
};
/** Como numa janela de terminal, com alguém digitando a resposta. */
const noTerminal = (atual: string, alvo: string, resposta: string) => {
  writeFileSync(noAr, atual.slice(0, 7));
  return spawnSync(
    "script",
    ["-qec", `bash ${path.join(projeto, "scripts/publicar.sh")} versao ${alvo}`, "/dev/null"],
    { encoding: "utf8", input: `${resposta}\n`, env: { ...ambiente, ALVO: alvo } },
  );
};

test("versão mais nova, ou a mesma, instala sem perguntar", () => {
  for (const [atual, alvo, ...argumentos] of [
    [antiga, nova],
    [antiga, media, media],
    [nova, nova, nova],
  ] as [string, string, ...string[]][]) {
    const { status, stderr } = publicar(atual, alvo, ...argumentos);
    assert.equal(status, 0, stderr);
    assert.doesNotMatch(stderr, /mais antiga/);
  }
  assert.deepEqual(instalados(), [nova, media, nova]);
});

test("versão mais antiga não instala sozinha, e diz o que sairia do ar", () => {
  const { status, stderr } = publicar(nova, antiga, antiga);
  assert.equal(status, 1);
  assert.match(stderr, /mais antiga que a do ar/);
  assert.match(stderr, /Imagem de compartilhamento/);
  assert.match(stderr, /Escudos novos/);
  assert.doesNotMatch(stderr, /Primeira versão/);
  assert.match(stderr, /--voltar/);
  assert.deepEqual(instalados(), []);
});

test("--voltar confirma, em qualquer posição", () => {
  assert.equal(publicar(nova, antiga, antiga, "--voltar").status, 0);
  assert.equal(publicar(nova, media, "--voltar", media).status, 0);
  assert.deepEqual(instalados(), [antiga, media]);
});

test("no terminal, só a palavra sim instala", () => {
  for (const resposta of ["", "n", "s"]) {
    const { status, stdout } = noTerminal(nova, antiga, resposta);
    assert.equal(status, 1, stdout);
    assert.match(stdout, /nada foi instalado/);
  }
  assert.deepEqual(instalados(), []);
  const { status, stdout } = noTerminal(nova, antiga, "sim");
  assert.equal(status, 0, stdout);
  assert.deepEqual(instalados(), [antiga]);
});

test("versão desconhecida no ar também pede confirmação", () => {
  const { status, stderr } = publicar("fffffff", nova);
  assert.equal(status, 1);
  assert.match(stderr, /Não reconheço a versão/);
  assert.deepEqual(instalados(), []);
});

test("com o site fora do ar, a volta não é barrada", () => {
  const { status, stderr } = publicar("", antiga, antiga);
  assert.equal(status, 0, stderr);
  assert.match(stderr, /não sei qual versão está no ar/);
  assert.deepEqual(instalados(), [antiga]);
});

test("opção errada ou dois commits não instalam nada", () => {
  assert.equal(publicar(antiga, nova, "--volta").status, 1);
  assert.equal(publicar(antiga, nova, media, nova).status, 1);
  assert.deepEqual(instalados(), []);
});
