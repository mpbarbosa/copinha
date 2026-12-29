import type { Sede } from "@/src/types";

/**
 * As 32 sedes da 1ª fase, na ordem dos grupos: a primeira é a do grupo 1.
 *
 * As posições são dos estádios no OpenStreetMap, lidas em 28/12/2026. Duas são aproximadas: a de
 * Cosmópolis é a da prefeitura, e a do Terceiro Milênio, a da avenida onde fica o CDC Maria Felizarda.
 */
export const SEDES: Sede[] = [
  { id: "votuporanga", nome: "Votuporanga", cidade: "Votuporanga", estadio: "Arena Dr. Plínio Marin", posicao: { latitude: -20.4066, longitude: -49.9658 } },
  { id: "jose-bonifacio", nome: "José Bonifácio", cidade: "José Bonifácio", estadio: "Estádio Antônio Pereira Braga", posicao: { latitude: -21.0605, longitude: -49.6856 } },
  { id: "sao-jose-do-rio-preto", nome: "São José do Rio Preto", cidade: "São José do Rio Preto", estadio: "Estádio Benedito Teixeira", posicao: { latitude: -20.7973, longitude: -49.3594 } },
  { id: "olimpia", nome: "Olímpia", cidade: "Olímpia", estadio: "Estádio Municipal Maria Tereza Breda", posicao: { latitude: -20.7342, longitude: -48.9148 } },
  { id: "assis", nome: "Assis", cidade: "Assis", estadio: "Estádio Antônio Viana da Silva", posicao: { latitude: -22.6587, longitude: -50.4333 } },
  { id: "presidente-prudente", nome: "Presidente Prudente", cidade: "Presidente Prudente", estadio: "Estádio Paulo Constantino", posicao: { latitude: -22.0986, longitude: -51.4151 } },
  { id: "embu-das-artes", nome: "Embu das Artes", cidade: "Embu das Artes", estadio: "Estádio Hermínio Espósito", posicao: { latitude: -23.6526, longitude: -46.8572 } },
  { id: "sorocaba", nome: "Sorocaba", cidade: "Sorocaba", estadio: "Estádio Walter Ribeiro", posicao: { latitude: -23.4898, longitude: -47.4488 } },
  { id: "franca", nome: "Franca", cidade: "Franca", estadio: "Estádio Dr. José Lancha Filho", posicao: { latitude: -20.5351, longitude: -47.3852 } },
  { id: "patrocinio-paulista", nome: "Patrocínio Paulista", cidade: "Patrocínio Paulista", estadio: "Estádio Galileu de Andrade Lopes", posicao: { latitude: -20.6447, longitude: -47.2761 } },
  { id: "jau", nome: "Jaú", cidade: "Jaú", estadio: "Estádio Zézinho Magalhães", posicao: { latitude: -22.2961, longitude: -48.5717 } },
  { id: "tiete", nome: "Tietê", cidade: "Tietê", estadio: "Estádio José Ferreira Alves", posicao: { latitude: -23.0945, longitude: -47.7161 } },
  { id: "ribeirao-preto", nome: "Ribeirão Preto", cidade: "Ribeirão Preto", estadio: "Estádio Dr. Francisco de Palma Travassos", posicao: { latitude: -21.1866, longitude: -47.7887 } },
  { id: "cravinhos", nome: "Cravinhos", cidade: "Cravinhos", estadio: "Estádio José Vessi", posicao: { latitude: -21.3498, longitude: -47.7293 } },
  { id: "sao-carlos", nome: "São Carlos", cidade: "São Carlos", estadio: "Estádio Prof. Luiz Augusto de Oliveira", posicao: { latitude: -22.0316, longitude: -47.9018 } },
  { id: "paulinia", nome: "Paulínia", cidade: "Paulínia", estadio: "Estádio Luiz Perissinotto", posicao: { latitude: -22.7626, longitude: -47.1574 } },
  { id: "cosmopolis", nome: "Cosmópolis", cidade: "Cosmópolis", estadio: "Estádio Thelmo de Almeida", posicao: { latitude: -22.6457, longitude: -47.1961, aproximada: true } },
  { id: "araras", nome: "Araras", cidade: "Araras", estadio: "Estádio Dr. Hermínio Ometto", posicao: { latitude: -22.3589, longitude: -47.3409 } },
  { id: "guarulhos", nome: "Guarulhos", cidade: "Guarulhos", estadio: "Estádio Antônio Soares de Oliveira", posicao: { latitude: -23.4706, longitude: -46.5522 } },
  { id: "capital-terceiro-milenio", nome: "Terceiro Milênio", cidade: "São Paulo", estadio: "Estádio Maria Felizarda", posicao: { latitude: -23.6721, longitude: -46.6941, aproximada: true } },
  { id: "mogi-das-cruzes", nome: "Mogi das Cruzes", cidade: "Mogi das Cruzes", estadio: "Estádio Pref. Francisco Ribeiro Nogueira", posicao: { latitude: -23.5178, longitude: -46.2062 } },
  { id: "itaquaquecetuba", nome: "Itaquaquecetuba", cidade: "Itaquaquecetuba", estadio: "Estádio Ildeu Silvestre do Carmo", posicao: { latitude: -23.4978, longitude: -46.3465 } },
  { id: "taubate", nome: "Taubaté", cidade: "Taubaté", estadio: "Estádio Joaquim de Morais Filho", posicao: { latitude: -23.0278, longitude: -45.5706 } },
  { id: "guaratingueta", nome: "Guaratinguetá", cidade: "Guaratinguetá", estadio: "Estádio Prof. Dario Rodrigues Leite", posicao: { latitude: -22.8075, longitude: -45.1855 } },
  { id: "barueri", nome: "Barueri", cidade: "Barueri", estadio: "Arena Crefisa Barueri", posicao: { latitude: -23.5129, longitude: -46.8995 } },
  { id: "santana-de-parnaiba", nome: "Santana de Parnaíba", cidade: "Santana de Parnaíba", estadio: "Estádio Municipal de Santana de Parnaíba", posicao: { latitude: -23.4389, longitude: -46.9177 } },
  { id: "osasco", nome: "Osasco", cidade: "Osasco", estadio: "Estádio Pref. José Liberatti", posicao: { latitude: -23.5113, longitude: -46.7764 } },
  { id: "capital-centro-olimpico", nome: "Centro Olímpico", cidade: "São Paulo", estadio: "Estádio CERET", posicao: { latitude: -23.5585, longitude: -46.5557 } },
  { id: "capital-nacional", nome: "Nacional", cidade: "São Paulo", estadio: "Estádio Nicolau Alayon", posicao: { latitude: -23.5183, longitude: -46.6853 } },
  { id: "capital-juventus", nome: "Juventus", cidade: "São Paulo", estadio: "Estádio Conde Rodolfo Crespi", posicao: { latitude: -23.5533, longitude: -46.6048 } },
  { id: "santo-andre", nome: "Santo André", cidade: "Santo André", estadio: "Estádio Pref. Bruno José Daniel", posicao: { latitude: -23.6696, longitude: -46.5093 } },
  { id: "capital-ibrachina", nome: "Ibrachina", cidade: "São Paulo", estadio: "Ibrachina Arena", posicao: { latitude: -23.5659, longitude: -46.6026 } },
];
