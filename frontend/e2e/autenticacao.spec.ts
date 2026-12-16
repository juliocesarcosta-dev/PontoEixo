import { emailUnico, expect, SENHA, test } from "./fixtures";

test.describe("Acesso", () => {
  test("sem sessão, qualquer tela interna manda para o login guardando o destino", async ({ page }) => {
    await page.goto("/inquilinos");
    await expect(page).toHaveURL(/\/login\?proximo=%2Finquilinos$/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });

  test("cria a conta pela tela, sai e entra de novo", async ({ page }) => {
    const email = emailUnico();

    await page.goto("/cadastro");
    await page.getByLabel("Nome").fill("Maria Proprietária");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(SENHA);
    await page.getByLabel("Confirme a senha").fill(SENHA);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page).toHaveURL("/painel");
    await expect(page.getByRole("heading", { name: "Painel" })).toBeVisible();
    await expect(page.getByText("Maria Proprietária")).toBeVisible();

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL("/login");

    await page.goto("/painel");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill("senhaErrada99");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert")).toBeVisible();

    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL("/painel");
  });

  test("depois do login, volta para a página que a pessoa tentou abrir", async ({ page, api }) => {
    const email = emailUnico();
    await api.enviar("POST", "/api/auth/registro", { nome: "Ana", email, senha: SENHA });

    await page.goto("/indicadores");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL("/indicadores");
  });
});
