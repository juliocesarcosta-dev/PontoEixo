/**
 * Chaves do cache do TanStack Query. Ficam num lugar só para que uma
 * alteração (ex.: criar inquilino) invalide exatamente as consultas afetadas.
 */
export const chaves = {
  usuario: ["usuario"] as const,
  imoveis: {
    todos: ["imoveis"] as const,
    lista: (status?: string) => ["imoveis", "lista", status ?? "todos"] as const,
    resumo: ["imoveis", "resumo"] as const,
    detalhe: (id: number) => ["imoveis", "detalhe", id] as const,
  },
  inquilinos: {
    todos: ["inquilinos"] as const,
    lista: (imovelId?: number) => ["inquilinos", "lista", imovelId ?? "todos"] as const,
    detalhe: (id: number) => ["inquilinos", "detalhe", id] as const,
  },
  documentos: {
    todos: ["documentos"] as const,
    lista: (filtros: object = {}) => ["documentos", "lista", filtros] as const,
  },
  drive: ["drive"] as const,
};
