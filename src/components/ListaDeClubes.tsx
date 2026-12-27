import { Escudo } from "@/src/components/Escudo";
import { Link } from "@/src/navegacao";
import type { Clube } from "@/src/types";

export const LinkDeClube = ({ clube }: { clube: Clube }) => (
  <Link
    para={{ secao: "clube", id: clube.id }}
    className="flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-trilho"
  >
    <Escudo clube={clube} />
    <span className="min-w-0 flex-1 font-semibold leading-tight">{clube.nome}</span>
    <span className="font-dados text-xs text-tinta-suave">{clube.uf}</span>
  </Link>
);

export const ListaDeClubes = ({ clubes }: { clubes: Clube[] }) => (
  <ul>
    {clubes.map((clube) => (
      <li key={clube.id}>
        <LinkDeClube clube={clube} />
      </li>
    ))}
  </ul>
);
