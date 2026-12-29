import { desfechoDoTorneio } from "@/campeao-core";
import { NOME_DO_SITE } from "@/pagina-core";
import { Escudo } from "@/src/components/Escudo";
import { ACERVO } from "@/src/data/acervo";
import { Link } from "@/src/navegacao";
import { usePartidas } from "@/src/partidas";

/** Anuncia o campeão e leva à tela dele. Não aparece antes de a final ter vencedor. */
export const FaixaDoCampeao = () => {
  const desfecho = desfechoDoTorneio(usePartidas());
  if (!desfecho) return null;
  const clube = ACERVO.clubes.find(({ id }) => id === desfecho.campeao)!;
  return (
    <Link
      para={{ secao: "campeao" }}
      className="mb-6 flex min-h-16 items-center gap-3 rounded-2xl border border-alerta/40 bg-festa px-4 py-3 transition-colors hover:border-alerta"
    >
      <span aria-hidden="true" className="text-2xl">
        🏆
      </span>
      <Escudo clube={clube} />
      <span className="min-w-0 flex-1">
        <span className="block font-titulo text-lg uppercase leading-tight tracking-wide">
          {clube.nome} campeão
        </span>
        <span className="block font-dados text-[11px] uppercase tracking-wider text-alerta">
          {NOME_DO_SITE}
        </span>
      </span>
      <span aria-hidden="true">›</span>
    </Link>
  );
};
