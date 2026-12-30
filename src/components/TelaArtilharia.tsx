import { useState } from "react";

import { dataEHora } from "@/agenda-core";
import { comPosicao } from "@/artilharia-core";
import { textoCorresponde } from "@/clube-core";
import { CampoDeBusca } from "@/src/components/Campos";
import { Cartao } from "@/src/components/Cartao";
import { Pagina } from "@/src/components/Pagina";
import { TabelaDeArtilheiros } from "@/src/components/TabelaDeArtilheiros";
import { ACERVO } from "@/src/data/acervo";
import { useArtilharia } from "@/src/useArtilharia";

const LIMITE = 30;

export const TelaArtilharia = () => {
  const artilharia = useArtilharia();
  const [busca, setBusca] = useState("");
  const [todos, setTodos] = useState(false);

  if (typeof artilharia === "string" || artilharia.data.length === 0)
    return (
      <Pagina largura="estreita" titulo="Artilharia">
        <Cartao>
          <p role="status">
            {artilharia === "buscando"
              ? "Buscando a artilharia…"
              : artilharia === "falhou"
                ? "Não conseguimos buscar a artilharia agora. Tente de novo em alguns minutos."
                : "A artilharia aparece aqui depois que a FPF publicar as súmulas dos primeiros jogos."}
          </p>
        </Cartao>
      </Pagina>
    );

  const { data, jogos, updatedAt } = artilharia;
  const achados = comPosicao(data).filter(({ nome, clube: id }) => {
    const clube = ACERVO.clubes.find((item) => item.id === id)!;
    return textoCorresponde(`${nome} ${clube.nome} ${clube.nomeFpf}`, busca);
  });
  const visiveis = todos || busca ? achados : achados.slice(0, LIMITE);

  return (
    <Pagina
      largura="estreita"
      titulo="Artilharia"
      descricao={`Súmulas lidas: ${jogos.comSumula} de ${jogos.encerrados} jogos encerrados`}
    >
      <p className="mb-4 max-w-3xl text-tinta-suave">
        Os gols vêm das súmulas da FPF, publicadas algumas horas depois de cada jogo. Gols contra e
        cobranças da decisão por pênaltis não contam.
        {updatedAt && ` Última súmula lida em ${dataEHora(updatedAt)}.`}
      </p>
      <div className="mb-4 max-w-md">
        <CampoDeBusca rotulo="Buscar por atleta ou clube" valor={busca} aoMudar={setBusca} />
      </div>
      {achados.length > 0 ? (
        <Cartao>
          <TabelaDeArtilheiros artilheiros={visiveis} />
        </Cartao>
      ) : (
        <p role="status">Nenhum atleta encontrado.</p>
      )}
      {visiveis.length < achados.length && (
        <button
          type="button"
          onClick={() => setTodos(true)}
          className="mt-4 min-h-11 cursor-pointer rounded-lg border border-destaque px-4 font-semibold text-destaque"
        >
          Mostrar todos os {achados.length} atletas
        </button>
      )}
    </Pagina>
  );
};
