import { useEffect } from "react";

import { tituloDoDocumento } from "@/pagina-core";
import { AvisoDeContato } from "@/src/components/Avisos";
import { Cabecalho } from "@/src/components/Cabecalho";
import { Rodape } from "@/src/components/Rodape";
import { Tela } from "@/src/components/Tela";
import { ACERVO } from "@/src/data/acervo";
import { ProvedorDeNavegacao, useNavegacao } from "@/src/navegacao";
import { ProvedorDePartidas, usePartidas } from "@/src/partidas";

const Moldura = () => {
  const { rota } = useNavegacao();
  const partidas = usePartidas();
  const titulo = tituloDoDocumento(rota, { ...ACERVO, partidas });

  useEffect(() => {
    document.title = titulo;
  }, [titulo]);

  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-[60] rounded-md bg-destaque px-4 py-3 text-sobre-destaque focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      >
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo" tabIndex={-1} className="min-h-[60vh] outline-none">
        <AvisoDeContato />
        <Tela rota={rota} />
      </main>
      <Rodape />
    </>
  );
};

export const App = () => (
  <ProvedorDeNavegacao>
    <ProvedorDePartidas>
      <Moldura />
    </ProvedorDePartidas>
  </ProvedorDeNavegacao>
);
