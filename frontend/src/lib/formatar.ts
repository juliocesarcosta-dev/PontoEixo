import type { StatusImovel, TipoDocumento, TipoImovel } from "@/api";

const moedaBR = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
const dataHoraBR = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function moeda(valor: number | null | undefined) {
  return valor === null || valor === undefined ? "—" : moedaBR.format(valor);
}

/** Data ISO sem hora ("2026-03-01"): monta a data local para não voltar um dia por fuso. */
export function data(iso: string | null | undefined) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.slice(0, 10).split("-").map(Number);
  return dataBR.format(new Date(ano, mes - 1, dia));
}

export function dataHora(iso: string | null | undefined) {
  return iso ? dataHoraBR.format(new Date(iso)) : "—";
}

export function tamanhoArquivo(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export const ROTULO_STATUS: Record<StatusImovel, string> = {
  VAGO: "Vago",
  ALUGADO: "Alugado",
  EM_MANUTENCAO: "Em manutenção",
};

export const ROTULO_TIPO_IMOVEL: Record<TipoImovel, string> = {
  CASA: "Casa",
  APARTAMENTO: "Apartamento",
  KITNET: "Kitnet",
  SALA_COMERCIAL: "Sala comercial",
  LOJA: "Loja",
  GALPAO: "Galpão",
  TERRENO: "Terreno",
  OUTRO: "Outro",
};

export const ROTULO_TIPO_DOCUMENTO: Record<TipoDocumento, string> = {
  CONTRATO: "Contrato",
  RELATORIO: "Relatório",
  BACKUP: "Backup",
};

/* ---- Máscaras de digitação ---- */

const digitos = (texto: string) => texto.replace(/\D/g, "");

export function mascaraCpf(texto: string) {
  return digitos(texto)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function mascaraCep(texto: string) {
  return digitos(texto).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
}

export function mascaraTelefone(texto: string) {
  const d = digitos(texto).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Confere os dígitos verificadores do CPF (a mesma regra do backend). */
export function cpfValido(texto: string) {
  const d = digitos(texto);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const verificador = (tamanho: number) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(d[i]) * (tamanho + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return verificador(9) === Number(d[9]) && verificador(10) === Number(d[10]);
}
