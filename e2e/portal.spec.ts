import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y, openPortal } from './helpers';

test.describe('portal da transparência', () => {
  test('sessões: cabeçalho da câmara, menu e lista de sessões', async ({ page }) => {
    await openPortal(page);
    await expect(page.getByRole('heading', { name: 'Sessões plenárias' })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Seções do portal' });
    for (const tab of ['Sessões', 'Votações', 'Vereadores', 'Dados abertos']) await expect(nav.getByRole('link', { name: tab })).toBeVisible();
    await expect(page.locator('a[href*="/sessao/"]').first()).toBeVisible();
    await expectNoSeriousA11y(page);
  });

  test('sessão: abre pela lista e mostra presença e pauta', async ({ page }) => {
    await openPortal(page);
    await page.locator('a[href*="/sessao/"]').first().click();
    await expect(page).toHaveURL(/\/sessao\/[0-9a-f-]{36}/);
    await expect(page.getByText(/Ordem do Dia/)).toBeVisible();
    await expect(page.getByRole('link', { name: /Todas as sessões/ })).toBeVisible();
  });

  test('votações: indicadores e dados abertos', async ({ page }) => {
    await openPortal(page, '/votacoes');
    await expect(page.getByRole('heading', { name: 'Votações', exact: true })).toBeVisible();
    await expect(page.locator('#dados-abertos')).toBeAttached();
    await expectNoSeriousA11y(page);
  });

  test('vereadores: lista e perfil', async ({ page }) => {
    await openPortal(page, '/vereadores');
    const cards = page.locator('a[href*="/vereadores/"]');
    await expect(cards.first()).toBeVisible();
    await expectNoSeriousA11y(page);
    await cards.first().click();
    await expect(page).toHaveURL(/\/vereadores\/[0-9a-f-]{36}/);
    await expect(page.locator('main h2, main h3').first()).toBeVisible();
  });
});

test.describe('acessibilidade (eMAG)', () => {
  test('atalhos levam ao conteúdo, menu e rodapé', async ({ page }) => {
    await openPortal(page);
    await expect(page.locator('a[accesskey="1"][href="#conteudo"]')).toBeAttached();
    await expect(page.locator('a[accesskey="2"][href="#menu"]')).toBeAttached();
    await expect(page.locator('a[accesskey="3"][href="#rodape"]')).toBeAttached();
    for (const id of ['conteudo', 'menu', 'rodape']) await expect(page.locator(`#${id}`)).toBeAttached();
    await page.getByRole('link', { name: /Ir para o conteúdo/ }).click();
    await expect(page).toHaveURL(/#conteudo$/);
  });

  test('alto contraste e tamanho do texto ficam salvos', async ({ page }) => {
    await openPortal(page);
    await page.getByRole('button', { name: /Alto contraste/ }).click();
    await expect(page.locator('html')).toHaveClass(/a11y-contrast/);
    await page.getByRole('button', { name: /Aumentar o texto/ }).click();
    const root = page.locator('div.min-h-screen').first();
    await expect(root).toHaveCSS('zoom', '1.1');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/a11y-contrast/);
    await expect(page.locator('div.min-h-screen').first()).toHaveCSS('zoom', '1.1');
    await page.getByRole('button', { name: /Alto contraste/ }).click();
    await page.getByRole('button', { name: /Tamanho normal do texto/ }).click();
    await expect(page.locator('html')).not.toHaveClass(/a11y-contrast/);
  });

  test('VLibras é carregado do servidor oficial', async ({ page }) => {
    await openPortal(page);
    await expect(page.locator('[vw-access-button]')).toBeAttached();
    await expect(page.locator('script#vlibras-plugin')).toHaveAttribute('src', 'https://vlibras.gov.br/app/vlibras-plugin.js');
  });
});
