import { ApiDeTeste, CPFS, emailUnico, expect, test } from "./fixtures";

test.describe("Inquilinos", () => {
  test("cadastra a partir do imóvel, que passa a constar como alugado, e registra a saída", async ({ page, api, logado }) => {
    void logado;
    const { id } = await api.criarImovel({ apelido: "Apto 302" });

    await page.goto(`/imoveis/${id}`);
    await page.getByRole("link", { name: "Inquilino", exact: true }).click();
    await expect(page.getByLabel("Imóvel onde mora")).toHaveValue(String(id));

    await page.getByLabel("Nome completo").fill("João da Silva");
    await page.getByLabel("CPF").fill("52998224725");
    await expect(page.getByLabel("CPF")).toHaveValue("529.982.247-25");
    await page.getByLabel("Data de entrada").fill("2026-03-10");
    await page.getByRole("button", { name: "Cadastrar inquilino" }).click();

    await expect(page.getByRole("heading", { name: "João da Silva" })).toBeVisible();
    await expect(page.getByText("10/03/2026")).toBeVisible();

    await page.getByRole("link", { name: "Apto 302" }).click();
    await expect(page.getByText("Alugado").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "João da Silva" })).toBeVisible();

    await page.getByRole("link", { name: "João da Silva" }).click();
    await page.getByRole("button", { name: "Registrar saída" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Registrar saída" }).click();
    await expect(page.getByText("Não mora em nenhum imóvel no momento.")).toBeVisible();

    await page.goto(`/imoveis/${id}`);
    await expect(page.getByText("Ninguém mora aqui")).toBeVisible();
  });

  test("o backend recusa CPF repetido e a tela mostra o motivo", async ({ page, api, logado }) => {
    void logado;
    await api.criarInquilino("Ana Souza", CPFS[1], null);

    await page.goto("/inquilinos/novo");
    await page.getByLabel("Nome completo").fill("Outra Ana");
    await page.getByLabel("CPF").fill(CPFS[1]);
    await page.getByRole("button", { name: "Cadastrar inquilino" }).click();

    await expect(page.getByText(/CPF/).filter({ hasText: /já/i })).toBeVisible();
    await expect(page).toHaveURL("/inquilinos/novo");
  });

  test("busca na lista pelo nome", async ({ page, api, logado }) => {
    void logado;
    await api.criarInquilino("Beatriz Lima", CPFS[2], null);
    await api.criarInquilino("Carlos Mendes", CPFS[3], null);

    await page.goto("/inquilinos");
    await page.getByRole("searchbox").fill("beatriz");

    await expect(page.getByRole("link", { name: "Beatriz Lima" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Carlos Mendes" })).toBeHidden();
  });

  test("um usuário não enxerga os dados de outro", async ({ page, api, logado, browser }) => {
    void logado;
    await api.criarImovel({ apelido: "Imóvel secreto" });

    const outroContexto = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const outraPagina = await outroContexto.newPage();
    await new ApiDeTeste(outraPagina.request).registrarEEntrar("Outra pessoa", emailUnico());
    await outraPagina.goto("/imoveis");
    await expect(outraPagina.getByText("Nenhum imóvel cadastrado")).toBeVisible();
    await outroContexto.close();

    await page.goto("/imoveis");
    await expect(page.getByRole("link", { name: "Imóvel secreto" })).toBeVisible();
  });
});
