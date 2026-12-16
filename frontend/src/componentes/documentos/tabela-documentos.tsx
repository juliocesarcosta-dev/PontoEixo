import { ExternalLink } from "lucide-react";
import type { Documento } from "@/api";
import { Tabela, Td, Th, Tr } from "@/componentes/ui/tabela";
import { ROTULO_TIPO_DOCUMENTO, dataHora, tamanhoArquivo } from "@/lib/formatar";

export function TabelaDocumentos({ documentos, semTipo }: { documentos: Documento[]; semTipo?: boolean }) {
  return (
    <Tabela>
      <thead>
        <tr>
          <Th>Arquivo</Th>
          {!semTipo && <Th>Tipo</Th>}
          <Th className="text-right">Tamanho</Th>
          <Th>Enviado em</Th>
          <Th className="w-0">
            <span className="sr-only">Abrir</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {documentos.map((documento) => (
          <Tr key={documento.id}>
            <Td className="max-w-md truncate font-medium" title={documento.nomeArquivo}>
              {documento.nomeArquivo}
            </Td>
            {!semTipo && <Td className="text-tinta-suave">{ROTULO_TIPO_DOCUMENTO[documento.tipo]}</Td>}
            <Td className="numeros text-right text-tinta-suave">{tamanhoArquivo(documento.tamanhoBytes)}</Td>
            <Td className="numeros whitespace-nowrap text-tinta-suave">{dataHora(documento.criadoEm)}</Td>
            <Td className="whitespace-nowrap">
              {documento.driveLink && (
                <a
                  href={documento.driveLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-vercelli-700 hover:underline"
                >
                  Abrir no Drive
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              )}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Tabela>
  );
}
