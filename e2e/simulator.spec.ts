import { expect, test } from "@playwright/test";

test.describe("Quanto Fica — Fluxo Crítico do Simulador", () => {
  test("inicia com campos vazios, formata valores e exibe comparativo SAC vs PRICE ao simular", async ({
    page,
  }) => {
    await page.goto("/");

    const propertyInput = page.getByLabel("Valor do imóvel");
    const downPaymentInput = page.getByLabel("Valor de entrada");
    const termInput = page.getByLabel("Prazo");
    const rateInput = page.getByLabel("Taxa de juros efetiva");

    await expect(propertyInput).toHaveValue("");
    await expect(page.locator("#simulation-results")).toHaveCount(0);

    await propertyInput.fill("500000");
    await expect(propertyInput).toHaveValue("500.000");

    await downPaymentInput.fill("100000");
    await expect(downPaymentInput).toHaveValue("100.000");

    await termInput.fill("30");
    await rateInput.fill("10,5");

    await page.getByRole("button", { name: "Simular financiamento" }).click();

    await expect(page.locator("#simulation-results")).toBeVisible();
    await expect(page.getByText("Tabela SAC", { exact: true })).toBeVisible();
    await expect(page.getByText("Tabela PRICE", { exact: true })).toBeVisible();
    await expect(page.getByText("Menor custo")).toBeVisible();
  });

  test("ativa Análise completa, recalcula amortização extra e alterna tabela para Resumo Anual", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Testar com exemplo" }).click();
    await expect(page.locator("#simulation-results")).toBeVisible();

    await page.getByRole("switch", { name: "Análise completa" }).click();

    const extraInput = page.getByLabel("Amortização extra");
    await expect(extraInput).toBeVisible();
    await extraInput.fill("1000");

    await expect(page.getByText(/Economia extra no SAC:/i)).toBeVisible();

    await page.getByRole("button", { name: "Resumo Anual" }).click();
    await expect(
      page.getByRole("cell", { name: "Ano 1", exact: true }),
    ).toBeVisible();
  });

  test("carrega simulação via URL compartilhável e permite Limpar + Desfazer", async ({
    page,
  }) => {
    await page.goto("/?v=600000&e=120000&p=240&j=9.5&full=1");

    await expect(page.locator("#simulation-results")).toBeVisible();
    await expect(page.getByLabel("Valor do imóvel")).toHaveValue("600.000");
    await expect(
      page.getByRole("switch", { name: "Análise completa" }),
    ).toBeChecked();

    await page.getByRole("button", { name: "Limpar" }).click();
    await expect(page.locator("#simulation-results")).toHaveCount(0);
    await expect(page.getByText("Dados da simulação limpos.")).toBeVisible();

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(page.locator("#simulation-results")).toBeVisible();
    await expect(page.getByLabel("Valor do imóvel")).toHaveValue("600.000");
  });

  test("rota /saved renderiza com degradação graciosa sem banco configurado", async ({
    page,
  }) => {
    const response = await page.goto("/saved");
    expect(response?.status()).toBeLessThan(500);
    await expect(page.getByText("Quanto Fica").first()).toBeVisible();
  });

  test("abre o modal customizado ao clicar em Salvar cenário", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Testar com exemplo" }).click();
    await expect(page.locator("#simulation-results")).toBeVisible();

    await page.getByRole("button", { name: "Salvar cenário" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Salvar simulação")).toBeVisible();
    await expect(dialog.getByLabel("Nome do cenário")).toHaveValue(
      /Imóvel R\$ 500k/,
    );

    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();
  });

  test("exibe badge e opções de atualização ao reabrir cenário para edição", async ({
    page,
  }) => {
    await page.goto(
      "/?v=500000&e=100000&p=360&j=10.5&full=1&savedId=demo-123&savedTitle=Ap%C3%AA%20Centro",
    );

    await expect(page.getByText("Editando: Apê Centro")).toBeVisible();
    await page.getByRole("button", { name: "Salvar alterações" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Atualizar cenário" }),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Salvar como novo" }),
    ).toBeVisible();
  });

  test("alterna para Consórcio, simula exemplo e calcula lance embutido", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Consórcio", exact: true }).click();
    await page.getByRole("button", { name: "Testar com exemplo" }).click();

    await expect(page.locator("#consortium-results")).toBeVisible();
    await expect(page.getByText("Custo Total do Plano")).toBeVisible();
    await expect(page.getByText("Transparência da Carta")).toBeVisible();

    await page
      .getByRole("switch", { name: "Análise completa" })
      .click();

    await page
      .getByRole("combobox", { name: "Modalidade de lance" })
      .click();
    await page.getByRole("option", { name: "Lance embutido" }).click();
    await page.getByLabel("Percentual do lance").fill("25");

    await expect(page.getByText("Desconto do lance embutido")).toBeVisible();

    await page.getByRole("button", { name: "Salvar cenário" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Carta de crédito")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancelar" }).click();
  });

  test("atualiza estado do simulador ao navegar pelo menu entre /saved e /", async ({
    page,
  }) => {
    await page.goto(
      "/?v=500000&e=100000&p=360&j=10.5&full=1&savedId=demo-123&savedTitle=Ap%C3%AA%20Centro",
    );
    await expect(page.getByText("Editando: Apê Centro")).toBeVisible();

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Cenários salvos" })
      .click();
    await page.waitForURL("**/saved");

    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Simulador" })
      .click();
    await page.waitForURL("**/");

    await expect(page.getByText("Editando: Apê Centro")).toHaveCount(0);
    await expect(page.getByLabel("Valor do imóvel")).toHaveValue("");
  });
});
