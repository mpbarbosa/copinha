/** Linha de comando do lançamento manual. Sem argumentos, mostra a ajuda. */

import { aplicarEspn } from "@/espn-core";
import { ARQUIVO_ESPN, lerMemoriaDoDisco } from "@/espn-store";
import { ErroDeLancamento, executar } from "@/lancamento-core";
import { ARQUIVO_MANUAL, gravarArquivo, lerArquivo } from "@/manual-store";
import { ACERVO_COMPLETO } from "@/src/data/acervo";

const comando = process.argv.slice(2);

try {
  const { manual, problemas } = lerArquivo(ARQUIVO_MANUAL);
  // Gravar agora apagaria de vez o que a leitura descartou.
  if (problemas.length > 0)
    throw new ErroDeLancamento(`Corrija ${ARQUIVO_MANUAL} antes: ${problemas.join("; ")}.`);
  // Com os placares do ESPN, a consulta mostra o mesmo que o site.
  const partidas = aplicarEspn(ACERVO_COMPLETO.partidas, lerMemoriaDoDisco(ARQUIVO_ESPN));
  const resultado = executar(comando, manual, { ...ACERVO_COMPLETO, partidas }, new Date());
  if (resultado.manual) gravarArquivo(ARQUIVO_MANUAL, resultado.manual, comando);
  console.log(resultado.texto);
} catch (erro) {
  console.error(erro instanceof ErroDeLancamento ? erro.message : erro);
  process.exitCode = 1;
}
