import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/classes";

const estiloDeEntrada =
  "block w-full rounded-md border border-linha-forte bg-white px-3 text-sm text-tinta placeholder:text-tinta-fraca " +
  "focus:border-vercelli-500 focus:outline-none focus:ring-2 focus:ring-vercelli-100 " +
  "disabled:bg-fundo disabled:text-tinta-fraca aria-invalid:border-red-400 aria-invalid:focus:ring-red-100";

type CampoProps = {
  rotulo: string;
  erro?: string;
  dica?: string;
  opcional?: boolean;
  className?: string;
  children: (atributos: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
};

/**
 * Rótulo + controle + mensagem. O controle recebe id e atributos de
 * acessibilidade prontos, para o leitor de tela ler o erro junto do campo.
 */
export function Campo({ rotulo, erro, dica, opcional, className, children }: CampoProps) {
  const id = useId();
  const idMensagem = `${id}-mensagem`;
  const mensagem = erro ?? dica;

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-semibold text-tinta-suave">
        {rotulo}
        {opcional && <span className="ml-1 font-normal text-tinta-fraca">(opcional)</span>}
      </label>
      {children({
        id,
        "aria-invalid": erro ? true : undefined,
        "aria-describedby": mensagem ? idMensagem : undefined,
      })}
      {mensagem && (
        <p id={idMensagem} className={cx("text-[13px]", erro ? "text-red-700" : "text-tinta-fraca")}>
          {mensagem}
        </p>
      )}
    </div>
  );
}

export function Entrada({ className, ...resto }: ComponentProps<"input">) {
  return <input className={cx(estiloDeEntrada, "h-10", className)} {...resto} />;
}

export function Selecao({ className, ...resto }: ComponentProps<"select">) {
  return <select className={cx(estiloDeEntrada, "h-10 pr-8", className)} {...resto} />;
}

export function AreaDeTexto({ className, ...resto }: ComponentProps<"textarea">) {
  return <textarea className={cx(estiloDeEntrada, "min-h-24 py-2", className)} {...resto} />;
}
