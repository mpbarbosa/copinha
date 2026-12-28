import { dataEHora } from "@/agenda-core";

export const Rodape = () => (
  <footer className="mx-auto mt-16 max-w-5xl px-4 pb-10 text-center font-dados text-xs leading-6 text-tinta-suave">
    <p>
      Site independente para acompanhar a Copa São Paulo de Futebol Júnior, sem vínculo com a FPF ou
      com os clubes. Nomes e marcas pertencem aos seus donos.
    </p>
    <p className="mt-2">
      Veja também:{" "}
      <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="https://copa2026.mpbarbosa.com">
        copa2026
      </a>{" "}
      e{" "}
      <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="https://brasileirao.mpbarbosa.com">
        brasileirao
      </a>
    </p>
    <p className="mt-2">
      Versão {__VERSAO__} · commit {__BUILD_SHA__}
      {__BUILD_TIME__ && (
        <>
          {" "}
          · gerado em <time dateTime={__BUILD_TIME__}>{dataEHora(__BUILD_TIME__)}</time> (Brasília)
        </>
      )}
    </p>
  </footer>
);
