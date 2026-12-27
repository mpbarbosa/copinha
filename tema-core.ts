/** Escolha de tema. O script em index.html repete esta regra antes da 1ª pintura. */

export type Tema = "claro" | "escuro";

export const CHAVE_DO_TEMA = "copinha:tema";

/** A escolha salva vence; sem ela, vale a preferência do aparelho. */
export const temaInicial = (salvo: string | null, aparelhoEscuro: boolean): Tema => {
  if (salvo === "claro" || salvo === "escuro") return salvo;
  return aparelhoEscuro ? "escuro" : "claro";
};

export const temaOposto = (tema: Tema): Tema => (tema === "claro" ? "escuro" : "claro");
