import type { Imovel, Inquilino, StatusImovel, TipoImovel } from "@/api";

/**
 * Indicadores da carteira, calculados a partir das listas de imóveis e de
 * inquilinos. Funções puras: recebem os dados e a data de hoje.
 */

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function dataLocal(iso: string) {
  const [ano, mes, dia] = iso.slice(0, 10).split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function mesesEntre(inicio: Date, fim: Date) {
  return (
    (fim.getFullYear() - inicio.getFullYear()) * 12 +
    (fim.getMonth() - inicio.getMonth()) -
    (fim.getDate() < inicio.getDate() ? 1 : 0)
  );
}

export function calcularIndicadores(imoveis: Imovel[], inquilinos: Inquilino[], hoje = new Date()) {
  const porStatus = (status: StatusImovel) => imoveis.filter((i) => i.status === status);
  const somaAluguel = (lista: Imovel[]) => lista.reduce((t, i) => t + (i.valorAluguel ?? 0), 0);

  const alugados = porStatus("ALUGADO");
  const vagos = porStatus("VAGO");
  const emManutencao = porStatus("EM_MANUTENCAO");
  const comValor = imoveis.filter((i) => i.valorAluguel !== null);

  // Ocupação considera só o que pode ser alugado: imóvel em manutenção fica fora da conta.
  const disponiveis = alugados.length + vagos.length;

  const moradores = inquilinos.filter((i) => i.imovel && i.dataEntrada);
  const permanencias = moradores.map((i) => Math.max(0, mesesEntre(dataLocal(i.dataEntrada!), hoje)));

  // Receita por tipo: o que está entrando (alugados) e o que está parado (vagos).
  const tipos = new Map<TipoImovel, { recebido: number; parado: number; manutencao: number }>();
  for (const imovel of imoveis) {
    const atual = tipos.get(imovel.tipo) ?? { recebido: 0, parado: 0, manutencao: 0 };
    const valor = imovel.valorAluguel ?? 0;
    if (imovel.status === "ALUGADO") atual.recebido += valor;
    else if (imovel.status === "VAGO") atual.parado += valor;
    else atual.manutencao += valor;
    tipos.set(imovel.tipo, atual);
  }

  // Imóveis por cidade, com o status de cada um.
  const cidades = new Map<string, Record<StatusImovel, number>>();
  for (const imovel of imoveis) {
    const nome = `${imovel.endereco.cidade}/${imovel.endereco.uf}`;
    const atual = cidades.get(nome) ?? { ALUGADO: 0, VAGO: 0, EM_MANUTENCAO: 0 };
    atual[imovel.status] += 1;
    cidades.set(nome, atual);
  }

  // Entrada dos inquilinos atuais nos últimos 12 meses.
  const entradas = Array.from({ length: 12 }, (_, i) => {
    const mes = new Date(hoje.getFullYear(), hoje.getMonth() - 11 + i, 1);
    const quantidade = moradores.filter((m) => {
      const d = dataLocal(m.dataEntrada!);
      return d.getFullYear() === mes.getFullYear() && d.getMonth() === mes.getMonth();
    }).length;
    return {
      rotulo: MESES[mes.getMonth()],
      rotuloLongo: `${MESES[mes.getMonth()]}/${mes.getFullYear()}`,
      valor: quantidade,
    };
  });

  return {
    total: imoveis.length,
    alugados: alugados.length,
    vagos: vagos.length,
    emManutencao: emManutencao.length,
    taxaDeOcupacao: disponiveis ? alugados.length / disponiveis : 0,
    receitaMensal: somaAluguel(alugados),
    receitaParada: somaAluguel(vagos),
    receitaEmManutencao: somaAluguel(emManutencao),
    aluguelMedio: comValor.length ? somaAluguel(comValor) / comValor.length : null,
    moradores: moradores.length,
    semImovel: inquilinos.length - moradores.length,
    permanenciaMediaEmMeses: permanencias.length ? permanencias.reduce((a, b) => a + b, 0) / permanencias.length : null,
    porTipo: [...tipos.entries()]
      .map(([tipo, valores]) => ({ tipo, ...valores, total: valores.recebido + valores.parado + valores.manutencao }))
      .sort((a, b) => b.total - a.total),
    porCidade: [...cidades.entries()]
      .map(([cidade, valores]) => ({ cidade, valores, total: valores.ALUGADO + valores.VAGO + valores.EM_MANUTENCAO }))
      .sort((a, b) => b.total - a.total),
    entradas,
  };
}
