import { Cartao } from "@/src/components/Cartao";
import { Pagina } from "@/src/components/Pagina";
import { CLASSE_DE_LINK } from "@/src/components/Secao";
import { Link } from "@/src/navegacao";

export const NaoEncontrada = () => (
  <Pagina titulo="Página não encontrada">
    <Cartao>
      <p>Não há nada neste endereço.</p>
      <Link para={{ secao: "inicio" }} className={CLASSE_DE_LINK}>
        Voltar ao início
      </Link>
    </Cartao>
  </Pagina>
);
