import { Cartao } from "@/src/components/Cartao";
import { Pagina } from "@/src/components/Pagina";

/** Ocupa as rotas cujas telas vêm em etapas seguintes; ver o plano. */
export const TelaProvisoria = ({ titulo }: { titulo: string }) => (
  <Pagina titulo={titulo}>
    <Cartao>
      <p>Esta tela está em construção.</p>
    </Cartao>
  </Pagina>
);
