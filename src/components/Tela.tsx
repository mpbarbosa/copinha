import { tituloDaRota } from "@/pagina-core";
import type { Rota } from "@/route-core";
import { NaoEncontrada } from "@/src/components/NaoEncontrada";
import { TelaAoVivo } from "@/src/components/TelaAoVivo";
import { TelaClube } from "@/src/components/TelaClube";
import { TelaClubes } from "@/src/components/TelaClubes";
import { TelaGrupo } from "@/src/components/TelaGrupo";
import { TelaGrupos } from "@/src/components/TelaGrupos";
import { TelaInicio } from "@/src/components/TelaInicio";
import { TelaJogos } from "@/src/components/TelaJogos";
import { TelaMataMata } from "@/src/components/TelaMataMata";
import { TelaPartida } from "@/src/components/TelaPartida";
import { TelaProvisoria } from "@/src/components/TelaProvisoria";
import { ACERVO } from "@/src/data/acervo";
import { usePartidas } from "@/src/partidas";

/** Escolhe a tela de uma rota já resolvida, em que clube, grupo e partida existem. */
export const Tela = ({ rota }: { rota: Rota }) => {
  const partidas = usePartidas();
  switch (rota.secao) {
    case "inicio":
      return <TelaInicio />;
    case "ao-vivo":
      return <TelaAoVivo />;
    case "jogos":
      return <TelaJogos dia={rota.dia} titulo={tituloDaRota(rota, ACERVO)} />;
    case "grupos":
      return <TelaGrupos />;
    case "grupo":
      return <TelaGrupo grupo={ACERVO.grupos.find((item) => item.numero === rota.numero)!} />;
    case "mata-mata":
      return <TelaMataMata vista={rota.vista} />;
    case "clubes":
      return <TelaClubes />;
    case "clube":
      return <TelaClube clube={ACERVO.clubes.find((item) => item.id === rota.id)!} />;
    case "partida":
      return <TelaPartida partida={partidas.find((item) => item.id === rota.id)!} />;
    case "nao-encontrada":
      return <NaoEncontrada />;
    default:
      return <TelaProvisoria titulo={tituloDaRota(rota, ACERVO)} />;
  }
};
