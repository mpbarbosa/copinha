import type { ReactNode } from "react";

import { diaDe, horaDe } from "@/agenda-core";
import { semContato } from "@/atualidade-core";
import { diaCurto } from "@/pagina-core";
import { useContato } from "@/src/partidas";
import type { Partida } from "@/src/types";

const Aviso = ({ children }: { children: ReactNode }) => (
  <p role="status" className="rounded-xl border border-alerta bg-superficie px-4 py-3 text-alerta">
    {children}
  </p>
);

/** "às 11:42", com o dia quando não é hoje. */
const quando = (instante: string, agora: Date): string =>
  diaDe(instante) === diaDe(agora)
    ? `às ${horaDe(instante)}`
    : `em ${diaCurto(diaDe(instante))}, às ${horaDe(instante)}`;

/** Em todas as telas, quando o navegador não alcança o site. */
export const AvisoDeContato = () => {
  const contato = useContato();
  if (!semContato(contato)) return null;
  return (
    <div className="mx-auto mt-4 max-w-7xl px-4">
      <Aviso>
        <strong>Sem contato com o site.</strong>{" "}
        {contato.respondeu === null
          ? "Você vê só a agenda, sem placares."
          : `Placares recebidos ${quando(new Date(contato.respondeu).toISOString(), new Date())}.`}{" "}
        Tentando de novo a cada 30 segundos.
      </Aviso>
    </div>
  );
};

/** Quando algum jogo ao vivo da tela está com placar velho. */
export const AvisoDePlacar = ({ partidas, agora }: { partidas: Partida[]; agora: Date }) => {
  const contato = useContato();
  const velhas = partidas.filter((partida) => partida.desatualizada);
  // Sem contato, o aviso do alto da página já explica.
  if (velhas.length === 0 || semContato(contato)) return null;
  const [unica] = velhas;
  const desde = velhas.length === 1 ? unica?.desatualizada?.desde : null;
  return (
    <Aviso>
      <strong>Placar desatualizado.</strong>{" "}
      {velhas.length === 1
        ? desde
          ? `A última confirmação foi ${quando(desde, agora)}. O jogo pode ter mudado ou acabado.`
          : "Não conseguimos confirmar este jogo. Ele pode ter mudado ou acabado."
        : `Não conseguimos confirmar ${velhas.length} jogos. Eles podem ter mudado ou acabado.`}
    </Aviso>
  );
};
