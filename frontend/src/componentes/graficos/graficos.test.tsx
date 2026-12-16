import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { BarraSegmentada, BarrasEmpilhadas, BarrasHorizontais, Colunas, DadosEmTabela } from "./graficos";

const SERIES = [
  { chave: "a", rotulo: "Alugado", cor: "#235c75" },
  { chave: "v", rotulo: "Vago", cor: "#e8a317" },
];

describe("BarrasHorizontais", () => {
  const itens = [
    { rotulo: "Casa", valor: 2000, formatado: "R$ 2.000" },
    { rotulo: "Loja", valor: 1000, formatado: "R$ 1.000" },
    { rotulo: "Terreno", valor: 0, formatado: "R$ 0" },
  ];

  it("desenha a barra proporcional ao maior valor e escreve o valor na ponta", () => {
    render(<BarrasHorizontais itens={itens} nomeDaSerie="Aluguel" />);

    const casa = screen.getByLabelText("Casa: Aluguel R$ 2.000");
    const loja = screen.getByLabelText("Loja: Aluguel R$ 1.000");
    expect(casa).toHaveStyle({ width: "100%" });
    expect(loja).toHaveStyle({ width: "50%" });
    expect(screen.getByText("R$ 2.000")).toBeInTheDocument();
  });

  it("mostra a dica ao passar o mouse e ao focar pelo teclado", async () => {
    render(<BarrasHorizontais itens={itens} nomeDaSerie="Aluguel" />);

    fireEvent.pointerMove(screen.getByLabelText("Loja: Aluguel R$ 1.000"), { clientX: 10, clientY: 10 });
    const dica = await screen.findByRole("status");
    expect(within(dica).getByText("Loja")).toBeInTheDocument();
    expect(within(dica).getByText("R$ 1.000")).toBeInTheDocument();

    fireEvent.pointerLeave(screen.getByLabelText("Loja: Aluguel R$ 1.000"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await userEvent.tab();
    expect(await screen.findByRole("status")).toHaveTextContent("Casa");
  });
});

describe("BarrasEmpilhadas", () => {
  it("tem legenda, soma o total da linha e não desenha partes zeradas", () => {
    render(
      <BarrasEmpilhadas
        series={SERIES}
        linhas={[
          { rotulo: "Campinas/SP", valores: { a: 2, v: 3 } },
          { rotulo: "Santos/SP", valores: { a: 1, v: 0 } },
        ]}
      />,
    );

    expect(screen.getByText("Alugado")).toBeInTheDocument();
    expect(screen.getByText("Vago")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    // Santos: só a parte "Alugado" existe.
    expect(screen.getAllByLabelText(/^Santos\/SP:/)).toHaveLength(1);
    expect(screen.getAllByLabelText(/^Campinas\/SP:/)).toHaveLength(2);
  });
});

describe("BarraSegmentada", () => {
  it("mostra o valor e o percentual de cada parte", () => {
    render(
      <BarraSegmentada
        partes={[
          { ...SERIES[0], valor: 75 },
          { ...SERIES[1], valor: 25 },
        ]}
      />,
    );
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });
});

describe("Colunas", () => {
  const meses = (valores: number[]) =>
    valores.map((valor, i) => ({ rotulo: `m${i}`, rotuloLongo: `mês ${i}`, valor }));

  it("escreve o valor só no pico", () => {
    render(<Colunas itens={meses([0, 3, 1])} nomeDaSerie="entradas" />);
    const coluna = screen.getByLabelText("mês 1: entradas 3");
    expect(coluna.previousSibling).toHaveTextContent("3");
    expect(screen.getByLabelText("mês 2: entradas 1").previousSibling).toBeNull();
  });

  it("não escreve valor quando o pico empata", () => {
    render(<Colunas itens={meses([2, 2, 1])} nomeDaSerie="entradas" />);
    expect(screen.getByLabelText("mês 0: entradas 2").previousSibling).toBeNull();
    expect(screen.getByLabelText("mês 1: entradas 2").previousSibling).toBeNull();
  });
});

describe("DadosEmTabela", () => {
  it("mostra os mesmos números em tabela", async () => {
    render(<DadosEmTabela cabecalho={["Cidade", "Imóveis"]} linhas={[["Campinas/SP", 5]]} />);
    await userEvent.click(screen.getByText("Ver dados em tabela"));
    const tabela = screen.getByRole("table");
    expect(within(tabela).getByRole("columnheader", { name: "Imóveis" })).toBeInTheDocument();
    expect(within(tabela).getByRole("cell", { name: "5" })).toBeInTheDocument();
  });
});
