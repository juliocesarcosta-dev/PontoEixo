/** Tipos das respostas e requisições do backend (espelham os DTOs Java). */

export type Usuario = {
  id: number;
  nome: string;
  email: string;
};

export type StatusImovel = "VAGO" | "ALUGADO" | "EM_MANUTENCAO";

export type TipoImovel =
  | "CASA"
  | "APARTAMENTO"
  | "KITNET"
  | "SALA_COMERCIAL"
  | "LOJA"
  | "GALPAO"
  | "TERRENO"
  | "OUTRO";

export type Endereco = {
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
};

/** Posição no mapa, em graus decimais. */
export type Localizacao = {
  latitude: number;
  longitude: number;
};

export type Imovel = {
  id: number;
  apelido: string;
  tipo: TipoImovel;
  endereco: Endereco;
  valorAluguel: number | null;
  status: StatusImovel;
  observacoes: string | null;
  localizacao: Localizacao | null;
  criadoEm: string;
  atualizadoEm: string;
};

export type ImovelEntrada = {
  apelido: string;
  tipo: TipoImovel;
  endereco: Endereco;
  valorAluguel: number | null;
  observacoes: string | null;
  localizacao: Localizacao | null;
};

export type ResumoImoveis = {
  total: number;
  vagos: number;
  alugados: number;
  emManutencao: number;
};

export type Inquilino = {
  id: number;
  nome: string;
  cpf: string;
  email: string | null;
  telefone: string | null;
  imovel: { id: number; apelido: string } | null;
  dataEntrada: string | null;
  observacoes: string | null;
  criadoEm: string;
  atualizadoEm: string;
};

export type InquilinoEntrada = {
  nome: string;
  cpf: string;
  email: string | null;
  telefone: string | null;
  imovelId: number | null;
  dataEntrada: string | null;
  observacoes: string | null;
};

export type TipoDocumento = "CONTRATO" | "RELATORIO" | "BACKUP";

export type Documento = {
  id: number;
  tipo: TipoDocumento;
  nomeArquivo: string;
  tipoConteudo: string;
  tamanhoBytes: number;
  driveLink: string | null;
  inquilinoId: number | null;
  criadoEm: string;
};

export type StatusDrive = {
  disponivel: boolean;
  conectado: boolean;
  conectadoEm: string | null;
};
