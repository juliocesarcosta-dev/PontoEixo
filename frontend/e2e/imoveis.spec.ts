import { expect, test } from "./fixtures";

test.describe("Imóveis", () => {
  test("cadastra pelo formulário com CEP preenchendo o endereço e localização automática", async ({ page, logado }) => {
    void logado;
    await page.goto("/imoveis");
    await expect(page.getByText("Nenhum imóvel cadastrado")).toBeVisible();

    await page.getByRole("link", { name: "Novo imóvel" }).click();
    await page.getByLabel("Nome do imóvel").fill("Apto Paulista");
    await page.getByLabel("Tipo").selectOption("APARTAMENTO");
    await page.getByLabel(/Aluguel/).fill("2500");
    await page.getByLabel("CEP").fill("01310100");
    await expect(page.getByLabel("Rua")).toHaveValue("Avenida Paulista");
    await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo");
    await page.getByLabel("Número").fill("1000");
    await page.getByRole("button", { name: "Cadastrar imóvel" }).click();

    await expect(page).toHaveURL(/\/imoveis\/\d+$/);
    await expect(page.getByRole("heading", { name: /Apto Paulista/ })).toBeVisible();
    await expect(page.getByText("Vago").first()).toBeVisible();
    await expect(page.getByText("Avenida Paulista, 1000")).toBeVisible();
    // A localização veio do endereço: aparece o mapa, não o aviso de "sem localização".
    await expect(page.getByText("Sem localização no mapa")).toBeHidden();
    await expect(page.locator(".leaflet-marker-icon[title='Apto Paulista']")).toBeVisible();
  });

  test("mostra os erros de validação sem sair da tela", async ({ page, logado }) => {
    void logado;
    await page.goto("/imoveis/novo");
    await page.getByRole("button", { name: "Cadastrar imóvel" }).click();

    await expect(page.getByText("Dê um nome para reconhecer o imóvel")).toBeVisible();
    await expect(page).toHaveURL("/imoveis/novo");
  });

  test("edita, coloca em manutenção, filtra por status e remove", async ({ page, api, logado }) => {
    void logado;
    const { id } = await api.criarImovel({ apelido: "Casa Jardim" });
    await api.criarImovel({ apelido: "Loja Centro", tipo: "LOJA" });

    await page.goto(`/imoveis/${id}`);
    await page.getByRole("link", { name: "Editar" }).click();
    await page.getByLabel("Nome do imóvel").fill("Casa Jardim Europa");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByRole("heading", { name: /Casa Jardim Europa/ })).toBeVisible();

    await page.getByRole("button", { name: "Colocar em manutenção" }).click();
    await expect(page.getByRole("button", { name: "Encerrar manutenção" })).toBeVisible();

    await page.goto("/imoveis");
    await page.getByRole("navigation", { name: "Filtrar por status" }).getByRole("link", { name: "Em manutenção" }).click();
    await expect(page).toHaveURL(/status=EM_MANUTENCAO/);
    await expect(page.getByRole("link", { name: "Casa Jardim Europa" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Loja Centro" })).toBeHidden();

    await page.getByRole("link", { name: "Casa Jardim Europa" }).click();
    await page.getByRole("button", { name: "Remover imóvel" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remover" }).click();

    await expect(page).toHaveURL(/\/imoveis$/);
    await expect(page.getByRole("link", { name: "Casa Jardim Europa" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Loja Centro" })).toBeVisible();
  });
});
