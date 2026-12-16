import type { ComponentProps } from "react";
import { cx } from "@/lib/classes";

export function Tabela({ className, ...resto }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table className={cx("w-full border-collapse text-left text-sm", className)} {...resto} />
    </div>
  );
}

export function Th({ className, ...resto }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cx(
        "border-b border-linha bg-fundo/60 px-4 py-2.5 text-xs sm:px-5 font-semibold tracking-wide text-tinta-suave uppercase",
        className,
      )}
      {...resto}
    />
  );
}

export function Td({ className, ...resto }: ComponentProps<"td">) {
  return <td className={cx("border-b border-linha px-4 py-3 align-middle sm:px-5", className)} {...resto} />;
}

/** Linha clicável: o link fica no primeiro dado, o resto da linha só destaca. */
export function Tr({ className, ...resto }: ComponentProps<"tr">) {
  return <tr className={cx("last:[&>td]:border-b-0 hover:bg-vercelli-50/40", className)} {...resto} />;
}
