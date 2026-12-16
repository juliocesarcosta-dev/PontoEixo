import { CPFS, expect, test } from "./fixtures";

test.describe("Visualizações", () => {
  test.beforeEach(async ({ api, logado }) => {
    void logado;
    const alugado = await api.criarImovel({
      apelido: "Apto Centro",
      tipo: "APARTAMENTO",
      valorAluguel: 2000,
      localizacao: { latitude: -22.905, longitude: -47.06 },
    });
    await api.criarImovel({ apelido: "Casa Vaga", valorAluguel: 1000, localizacao: { latitude: -22.91, longitude: -47.07 } });
    await api.criarImovel({ apelido: "Terreno sem pino", tipo: "TERRENO", valorAluguel: null });
    await api.criarInquilino("João", CPFS[0], alugado.id, "2026-01-05");
  });

  test("mapa: um pino por imóvel localizado, com popup que leva ao imóvel", async ({ page }) => {
    await page.goto("/imoveis?visao=mapa");

    await expect(page.locator(".leaflet-marker-icon")).toHaveCount(2);
    await expect(page.getByText("1 imóvel sem localização")).toBeVisible();
    await expect(page.getByRole("link", { name: "Terreno sem pino" })).toHaveAttribute("href", /\/editar$/);

    await page.locator(".leaflet-marker-icon[title='Apto Centro']").click();
    const popup = page.locator(".leaflet-popup");
    await expect(popup.getByText("Alugado")).toBeVisible();
    await popup.getByRole("link", { name: "Abrir imóvel" }).click();
    await expect(page.getByRole("heading", { name: /Apto Centro/ })).toBeVisible();
  });

  test("3D: desenha a cena com um rótulo por imóvel", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (erro) => erros.push(erro.message));

    await page.goto("/imoveis?visao=3d");

    await expect(page.locator("canvas")).toBeVisible();
    for (const apelido of ["Apto Centro", "Casa Vaga", "Terreno sem pino"]) {
      await expect(page.getByText(apelido, { exact: true })).toBeVisible();
    }
    expect(erros).toEqual([]);
  });

  test("a escolha de visualização fica na URL e sobrevive ao recarregar", async ({ page }) => {
    await page.goto("/imoveis");
    const visoes = page.getByRole("navigation", { name: "Forma de visualizar" });
    await visoes.getByRole("link", { name: "Mapa" }).click();
    await expect(page).toHaveURL(/visao=mapa/);
    await page.reload();
    await expect(visoes.getByRole("link", { name: "Mapa" })).toHaveAttribute("aria-current", "page");
  });

  test("indicadores calculam ocupação e receita a partir dos cadastros", async ({ page }) => {
    await page.goto("/indicadores");

    const indicador = (rotulo: string) => page.getByText(rotulo, { exact: true }).locator("..");
    // 1 alugado de 3 disponíveis
    await expect(indicador("Taxa de ocupação")).toContainText("33%");
    await expect(indicador("Aluguel recebido por mês")).toContainText("2.000");
    await expect(indicador("Aluguel parado por mês")).toContainText("1.000");

    await expect(page.getByRole("heading", { name: "Imóveis por cidade" })).toBeVisible();
    await page.getByText("Ver dados em tabela").first().click();
    await expect(page.getByRole("table").first()).toBeVisible();
  });
});
