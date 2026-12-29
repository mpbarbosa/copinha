import type { Linha } from "@/classificacao-core";

/** Cor da linha na tabela. A marca ou o texto ao lado dizem o mesmo sem depender dela. */
export const CORES_DA_LINHA: Record<Linha["situacao"], string> = {
  classificado: "border-l-2 border-l-destaque bg-destaque/10",
  eliminado: "border-l-2 border-l-perigo bg-perigo/5",
  "em-disputa": "border-l-2 border-l-transparent",
};

/** A posição, ou o destino quando já está decidido. */
export const MarcaDePosicao = ({ linha, comecou }: { linha: Linha; comecou: boolean }) => {
  if (linha.situacao === "em-disputa") return <>{comecou ? linha.posicao : "–"}</>;
  const passou = linha.situacao === "classificado";
  return (
    <span
      title={passou ? "Classificado" : "Eliminado"}
      className={`grid size-4 place-items-center rounded-full text-[10px] font-bold leading-none ${
        passou ? "bg-destaque text-sobre-destaque" : "bg-perigo text-superficie"
      }`}
    >
      <span aria-hidden="true">{passou ? "✓" : "✕"}</span>
      <span className="sr-only">{passou ? "Classificado" : "Eliminado"}</span>
    </span>
  );
};
