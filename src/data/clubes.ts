import type { Clube } from "@/src/types";

/**
 * Os 128 clubes, na ordem em que aparecem na tabela da FPF.
 *
 * O `id` é escrito à mão e faz parte de endereços públicos: não o derive do nome.
 * "AA Portuguesa" é a Portuguesa Santista, distinta da Portuguesa (SAF).
 */
export const CLUBES: Clube[] = [
  // Grupo 1
  { id: "votuporanguense", nome: "Votuporanguense", uf: "SP", nomeFpf: "CA VOTUPORANGUENSE SP" },
  { id: "paulistano", nome: "Paulistano", uf: "MT", nomeFpf: "PAULISTANO FC MT" },
  { id: "fortaleza", nome: "Fortaleza", uf: "CE", nomeFpf: "FORTALEZA EC CE" },
  { id: "mirassol", nome: "Mirassol", uf: "SP", nomeFpf: "MIRASSOL FC SP" },
  // Grupo 2
  { id: "jose-bonifacio", nome: "José Bonifácio", uf: "SP", nomeFpf: "JOSÉ BONIFÁCIO FC SP" },
  { id: "olimpico", nome: "Olímpico", uf: "SE", nomeFpf: "OLÍMPICO EC SE" },
  { id: "america-rj", nome: "América", uf: "RJ", nomeFpf: "AMÉRICA FC RJ" },
  { id: "guarani", nome: "Guarani", uf: "SP", nomeFpf: "GUARANI FC SP" },
  // Grupo 3
  { id: "america-sp", nome: "América", uf: "SP", nomeFpf: "AMÉRICA FC SP" },
  { id: "athletic", nome: "Athletic", uf: "MG", nomeFpf: "ATHLETIC CLUB SAF MG" },
  { id: "gremio", nome: "Grêmio", uf: "RS", nomeFpf: "GRÊMIO FBPA RS" },
  { id: "araucaria", nome: "Araucária", uf: "PR", nomeFpf: "ARAUCÁRIA SAF PR" },
  // Grupo 4
  { id: "olimpia", nome: "Olímpia", uf: "SP", nomeFpf: "OLÍMPIA FC SP" },
  { id: "juventude-samas", nome: "Juventude Samas", uf: "MA", nomeFpf: "JUVENTUDE SAMAS MA" },
  { id: "goias", nome: "Goiás", uf: "GO", nomeFpf: "GOIÁS EC GO" },
  { id: "red-bull-bragantino", nome: "Red Bull Bragantino", uf: "SP", nomeFpf: "RED BULL BRAGANTINO SP" },
  // Grupo 5
  { id: "vitoria", nome: "Vitória", uf: "BA", nomeFpf: "EC VITÓRIA SAF BA" },
  { id: "csa", nome: "CSA", uf: "AL", nomeFpf: "CSA AL" },
  { id: "vocem", nome: "Vocem", uf: "SP", nomeFpf: "VOCEM SP" },
  { id: "fluminense-pi", nome: "Fluminense", uf: "PI", nomeFpf: "FLUMINENSE EC PI" },
  // Grupo 6
  { id: "chapecoense", nome: "Chapecoense", uf: "SC", nomeFpf: "A CHAPECOENSE F SC" },
  { id: "bangu", nome: "Bangu", uf: "RJ", nomeFpf: "BANGU AC RJ" },
  { id: "gremio-prudente", nome: "Grêmio Prudente", uf: "SP", nomeFpf: "GRÊMIO PRUDENTE SP" },
  { id: "rio-branco", nome: "Rio Branco", uf: "ES", nomeFpf: "RIO BRANCO AC SAF ES" },
  // Grupo 7
  { id: "referencia", nome: "Referência", uf: "SP", nomeFpf: "REFERÊNCIA FC SAF SP" },
  { id: "monte-roraima", nome: "Monte Roraima", uf: "RR", nomeFpf: "MONTE RORAIMA FC RR" },
  { id: "america-rn", nome: "América", uf: "RN", nomeFpf: "AMÉRICA FC SAF RN" },
  { id: "sertaozinho", nome: "Sertãozinho", uf: "SP", nomeFpf: "SERTÃOZINHO FC SP" },
  // Grupo 8
  { id: "real-soccer", nome: "Real Soccer", uf: "SP", nomeFpf: "REAL SOCCER SP" },
  { id: "tirol", nome: "Tirol", uf: "CE", nomeFpf: "SAF CFA TIROL CE" },
  { id: "corinthians", nome: "Corinthians", uf: "SP", nomeFpf: "SC CORINTHIANS PTA SP" },
  { id: "cerrado", nome: "Cerrado", uf: "GO", nomeFpf: "CERRADO EC GO" },
  // Grupo 9
  { id: "atletico-mineiro", nome: "Atlético Mineiro", uf: "MG", nomeFpf: "CLUBE ATLÉTICO MINEIRO MG" },
  { id: "ponte-preta", nome: "Ponte Preta", uf: "SP", nomeFpf: "AA PONTE PRETA SP" },
  { id: "francana", nome: "Francana", uf: "SP", nomeFpf: "AA FRANCANA SP" },
  { id: "uniao-atletico-clube", nome: "União Atlético Clube", uf: "TO", nomeFpf: "UNIÃO ATLÉTICO CLUBE TO" },
  // Grupo 10
  { id: "meia-noite", nome: "Meia Noite", uf: "SP", nomeFpf: "MEIA NOITE SAF SP" },
  { id: "cse", nome: "CSE", uf: "AL", nomeFpf: "CSE AL" },
  { id: "cuiaba", nome: "Cuiabá", uf: "MT", nomeFpf: "CUIABÁ EC MT" },
  { id: "coimbra", nome: "Coimbra", uf: "MG", nomeFpf: "COIMBRA EC SAF MG" },
  // Grupo 11
  { id: "xv-de-jau", nome: "XV de Jaú", uf: "SP", nomeFpf: "EC XV DE JAÚ SP" },
  { id: "ji-parana", nome: "Ji-Paraná", uf: "RO", nomeFpf: "JI-PARANÁ FC RO" },
  { id: "bahia", nome: "Bahia", uf: "BA", nomeFpf: "EC BAHIA SAF BA" },
  { id: "novorizontino", nome: "Novorizontino", uf: "SP", nomeFpf: "GRÊMIO NOVORIZONTINO SP" },
  // Grupo 12
  { id: "comercial-de-tiete", nome: "Comercial de Tietê", uf: "SP", nomeFpf: "COMERCIAL FC (TIETÊ) SP" },
  { id: "macapa", nome: "Macapá", uf: "AP", nomeFpf: "EC MACAPÁ AP" },
  { id: "nautico", nome: "Náutico", uf: "PE", nomeFpf: "NÁUTICO CAPIBARIBE PE" },
  { id: "ituano", nome: "Ituano", uf: "SP", nomeFpf: "ITUANO FC SP" },
  // Grupo 13
  { id: "comercial-de-ribeirao-preto", nome: "Comercial de Ribeirão Preto", uf: "SP", nomeFpf: "COMERCIAL FC RP SP" },
  { id: "qfc", nome: "QFC", uf: "RN", nomeFpf: "QFC SAF RN" },
  { id: "botafogo-rj", nome: "Botafogo", uf: "RJ", nomeFpf: "SAF BOTAFOGO RJ" },
  { id: "capivariano", nome: "Capivariano", uf: "SP", nomeFpf: "CAPIVARIANO FC SAF SP" },
  // Grupo 14
  { id: "coritiba", nome: "Coritiba", uf: "PR", nomeFpf: "CORITIBA FC SAF PR" },
  { id: "botafogo-sp", nome: "Botafogo", uf: "SP", nomeFpf: "BOTAFOGO F S/A SP" },
  { id: "i9", nome: "I9", uf: "SP", nomeFpf: "I9 FC SP" },
  { id: "uniao-abc", nome: "União/ABC", uf: "MS", nomeFpf: "CE UNIÃO / ABC MS" },
  // Grupo 15
  { id: "gremio-sao-carlense", nome: "Grêmio São-Carlense", uf: "SP", nomeFpf: "GRÊMIO SÃO-CARLENSE SP" },
  { id: "capitao-poco", nome: "Capitão Poço", uf: "PA", nomeFpf: "CAPITÃO POÇO EC PA" },
  { id: "sao-paulo", nome: "São Paulo", uf: "SP", nomeFpf: "SÃO PAULO FC SP" },
  { id: "quixada", nome: "Quixadá", uf: "CE", nomeFpf: "QUIXADÁ FC CE" },
  // Grupo 16
  { id: "paulinense", nome: "Paulinense", uf: "SP", nomeFpf: "SC PAULINENSE SP" },
  { id: "sao-jose-rs", nome: "São José", uf: "RS", nomeFpf: "EC SÃO JOSÉ RS" },
  { id: "avai", nome: "Avaí", uf: "SC", nomeFpf: "AVAÍ FC SC" },
  { id: "noroeste", nome: "Noroeste", uf: "SP", nomeFpf: "EC NOROESTE SP" },
  // Grupo 17
  { id: "cosmopolitano", nome: "Cosmopolitano", uf: "SP", nomeFpf: "COSMOPOLITANO SPORTS SP" },
  { id: "madureira", nome: "Madureira", uf: "RJ", nomeFpf: "MADUREIRA EC RJ" },
  { id: "remo", nome: "Remo", uf: "PA", nomeFpf: "CLUBE DO REMO PA" },
  { id: "agua-santa", nome: "Água Santa", uf: "SP", nomeFpf: "EC ÁGUA SANTA SP" },
  // Grupo 18
  { id: "santos", nome: "Santos", uf: "SP", nomeFpf: "SANTOS FC SP" },
  { id: "itabaiana", nome: "Itabaiana", uf: "SE", nomeFpf: "OLÍMPICA DE ITABAIANA SE" },
  { id: "uniao-sao-joao", nome: "União São João", uf: "SP", nomeFpf: "UNIÃO SÃO JOÃO SP" },
  { id: "porto-vitoria", nome: "Porto Vitória", uf: "ES", nomeFpf: "PORTO VITÓRIA FC ES" },
  // Grupo 19
  { id: "flamengo-de-guarulhos", nome: "Flamengo de Guarulhos", uf: "SP", nomeFpf: "AA FLAMENGO SP" },
  { id: "campo-grande", nome: "Campo Grande", uf: "MS", nomeFpf: "EC CAMPO GRANDE MS" },
  { id: "ceara", nome: "Ceará", uf: "CE", nomeFpf: "CEARÁ SC CE" },
  { id: "xv-de-piracicaba", nome: "XV de Piracicaba", uf: "SP", nomeFpf: "EC XV DE PIRACICABA SP" },
  // Grupo 20
  { id: "terceiro-milenio", nome: "Terceiro Milênio", uf: "SP", nomeFpf: "TERCEIRO MILÊNIO SP" },
  { id: "tailandia", nome: "Tailândia", uf: "PA", nomeFpf: "TAILÂNDIA FC PA" },
  { id: "retro", nome: "Retrô", uf: "PE", nomeFpf: "RETRÔ FC PE" },
  { id: "portuguesa", nome: "Portuguesa", uf: "SP", nomeFpf: "PORTUGUESA SAF SP" },
  // Grupo 21
  { id: "uniao-mogi", nome: "União Mogi", uf: "SP", nomeFpf: "UNIÃO MOGI DAS CRUZES FC SP" },
  { id: "barra", nome: "Barra", uf: "SC", nomeFpf: "BARRA FC LTDA. SC" },
  { id: "vasco-da-gama", nome: "Vasco da Gama", uf: "RJ", nomeFpf: "VASCO DA GAMA SAF RJ" },
  { id: "camacariense", nome: "Camaçariense", uf: "BA", nomeFpf: "SC CAMAÇARIENSE BA" },
  // Grupo 22
  { id: "itaquaquecetuba", nome: "Itaquaquecetuba", uf: "SP", nomeFpf: "ITAQUAQUECETUBA AC SP" },
  { id: "sobradinho", nome: "Sobradinho", uf: "DF", nomeFpf: "SOBRADINHO EC DF" },
  { id: "america-mg", nome: "América", uf: "MG", nomeFpf: "AMÉRICA FC SAF MG" },
  { id: "ferroviaria", nome: "Ferroviária", uf: "SP", nomeFpf: "FERROVIÁRIA SAF SP" },
  // Grupo 23
  { id: "internacional", nome: "Internacional", uf: "RS", nomeFpf: "SC INTERNACIONAL RS" },
  { id: "independencia", nome: "Independência", uf: "AC", nomeFpf: "INDEPENDÊNCIA FC AC" },
  { id: "taubate", nome: "Taubaté", uf: "SP", nomeFpf: "EC TAUBATÉ SP" },
  { id: "ga-sampaio", nome: "GA Sampaio", uf: "RR", nomeFpf: "GA SAMPAIO RR" },
  // Grupo 24
  { id: "atletico-guaratingueta", nome: "Atlético Guaratinguetá", uf: "SP", nomeFpf: "ATLÉTICO GUARATINGUETÁ SAF SP" },
  { id: "rio-grande", nome: "Rio Grande", uf: "RN", nomeFpf: "RIO GRANDE SAF RN" },
  { id: "vila-nova", nome: "Vila Nova", uf: "GO", nomeFpf: "VILA NOVA FC GO" },
  { id: "sao-jose-sp", nome: "São José", uf: "SP", nomeFpf: "SÃO JOSÉ EC SAF SP" },
  // Grupo 25
  { id: "santa-cruz", nome: "Santa Cruz", uf: "PE", nomeFpf: "SANTA CRUZ FC PE" },
  { id: "cascavel", nome: "Cascavel", uf: "PR", nomeFpf: "FC CASCAVEL PR" },
  { id: "palmeiras", nome: "Palmeiras", uf: "SP", nomeFpf: "SE PALMEIRAS SP" },
  { id: "pinheiro", nome: "Pinheiro", uf: "MA", nomeFpf: "PINHEIRO AC MA" },
  // Grupo 26
  { id: "juventude", nome: "Juventude", uf: "RS", nomeFpf: "EC JUVENTUDE RS" },
  { id: "fluminense-de-feira", nome: "Fluminense de Feira", uf: "BA", nomeFpf: "FLUMINENSE DE FEIRA FC BA" },
  { id: "sfera", nome: "Sfera", uf: "SP", nomeFpf: "SFERA SAF SP" },
  { id: "sao-paulo-ap", nome: "São Paulo", uf: "AP", nomeFpf: "SÃO PAULO FC DO AMAPÁ AP" },
  // Grupo 27
  { id: "osasco-sporting", nome: "Osasco Sporting", uf: "SP", nomeFpf: "OSASCO SPORTING SP" },
  { id: "batalhao", nome: "Batalhão", uf: "TO", nomeFpf: "BATALHÃO FC TO" },
  { id: "fluminense-rj", nome: "Fluminense", uf: "RJ", nomeFpf: "FLUMINENSE FC RJ" },
  { id: "nacional-fast-clube", nome: "Nacional Fast Clube", uf: "AM", nomeFpf: "NACIONAL FAST CLUBE AM" },
  // Grupo 28
  { id: "centro-olimpico", nome: "Centro Olímpico", uf: "SP", nomeFpf: "AD CENTRO OLÍMPICO SP" },
  { id: "sampaio-correa", nome: "Sampaio Corrêa", uf: "RJ", nomeFpf: "SAMPAIO CORRÊA FE RJ" },
  { id: "crb", nome: "CRB", uf: "AL", nomeFpf: "CRB AL" },
  { id: "portuguesa-santista", nome: "Portuguesa Santista", uf: "SP", nomeFpf: "AA PORTUGUESA SP" },
  // Grupo 29
  { id: "nacional", nome: "Nacional", uf: "SP", nomeFpf: "NACIONAL AC SP" },
  { id: "patriotas", nome: "Patriotas", uf: "PR", nomeFpf: "PATRIOTAS FC PR" },
  { id: "sport", nome: "Sport", uf: "PE", nomeFpf: "SPORT RECIFE PE" },
  { id: "sao-bernardo-fc", nome: "São Bernardo FC", uf: "SP", nomeFpf: "SÃO BERNARDO FC SAF SP" },
  // Grupo 30
  { id: "juventus", nome: "Juventus", uf: "SP", nomeFpf: "CA JUVENTUS SP" },
  { id: "canaa", nome: "Canaã", uf: "DF", nomeFpf: "CANAÃ EC DF" },
  { id: "criciuma", nome: "Criciúma", uf: "SC", nomeFpf: "CRICIÚMA EC SC" },
  { id: "ec-sao-bernardo", nome: "EC São Bernardo", uf: "SP", nomeFpf: "EC SÃO BERNARDO SAF SP" },
  // Grupo 31
  { id: "cruzeiro", nome: "Cruzeiro", uf: "MG", nomeFpf: "CRUZEIRO EC SAF MG" },
  { id: "treze", nome: "Treze", uf: "PB", nomeFpf: "TREZE FC PB" },
  { id: "santo-andre", nome: "Santo André", uf: "SP", nomeFpf: "EC SANTO ANDRÉ SP" },
  { id: "amadense", nome: "Amadense", uf: "SE", nomeFpf: "AMADENSE EC SE" },
  // Grupo 32
  { id: "ibrachina", nome: "Ibrachina", uf: "SP", nomeFpf: "IBRACHINA FC SP" },
  { id: "paysandu", nome: "Paysandu", uf: "PA", nomeFpf: "PAYSANDU SC PA" },
  { id: "atletico-goianiense", nome: "Atlético Goianiense", uf: "GO", nomeFpf: "ATLÉTICO GOIANIENSE SAF GO" },
  { id: "brasiliense", nome: "Brasiliense", uf: "DF", nomeFpf: "BRASILIENSE SAF DF" },
];
