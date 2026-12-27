/** Linha de comando do lançamento manual. Sem argumentos, mostra a ajuda. */

import { ErroDeLancamento, executar } from "@/lancamento-core";
import { ARQUIVO_MANUAL, gravarArquivo, lerArquivo } from "@/manual-store";
import { ACERVO } from "@/src/data/acervo";

const comando = process.argv.slice(2);

try {
  const { manual, problemas } = lerArquivo(ARQUIVO_MANUAL);
  // Gravar agora apagaria de vez o que a leitura descartou.
  if (problemas.length > 0)
    throw new ErroDeLancamento(`Corrija ${ARQUIVO_MANUAL} antes: ${problemas.join("; ")}.`);
  const resultado = executar(comando, manual, ACERVO, new Date());
  if (resultado.manual) gravarArquivo(ARQUIVO_MANUAL, resultado.manual, comando);
  console.log(resultado.texto);
} catch (erro) {
  console.error(erro instanceof ErroDeLancamento ? erro.message : erro);
  process.exitCode = 1;
}
