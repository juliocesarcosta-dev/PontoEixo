import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ErroApi } from "@/api";

/**
 * Coloca os erros de validação do backend (HTTP 400, campo "erros") embaixo
 * dos campos certos do formulário. Devolve a mensagem geral para os demais erros.
 *
 * Os nomes vêm como no Java ("endereco.cep"), que é o mesmo caminho usado pelo
 * react-hook-form.
 */
export function aplicarErrosDoBackend<T extends FieldValues>(
  erro: unknown,
  setError: UseFormSetError<T>,
): string | undefined {
  if (!(erro instanceof ErroApi)) {
    return "Não foi possível falar com o servidor. Verifique se ele está rodando.";
  }
  const campos = Object.entries(erro.erros);
  for (const [campo, mensagem] of campos) {
    setError(campo as Path<T>, { type: "servidor", message: mensagem });
  }
  return campos.length > 0 ? undefined : erro.message;
}

/** Converte "" em null, que é o que o backend espera para campos opcionais vazios. */
export function vazioParaNulo(valor: string | null | undefined) {
  const limpo = valor?.trim();
  return limpo ? limpo : null;
}

/**
 * Aplica uma máscara (CPF, CEP, telefone) enquanto a pessoa digita, mantendo
 * o campo registrado no react-hook-form.
 */
export function comMascara<R extends { onChange: (evento: { target: unknown; type?: unknown }) => unknown }>(
  registro: R,
  mascara: (texto: string) => string,
): R {
  return {
    ...registro,
    onChange: (evento: { target: HTMLInputElement; type?: unknown }) => {
      evento.target.value = mascara(evento.target.value);
      return registro.onChange(evento);
    },
  };
}
