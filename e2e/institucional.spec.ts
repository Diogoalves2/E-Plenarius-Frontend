import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y } from './helpers';

for (const [path, title, text] of [
  ['/privacidade', 'Privacidade e proteção de dados', /Lei 13\.709\/2018/],
  ['/acessibilidade', 'Acessibilidade', /eMAG/],
] as const) {
  test(`página ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(text).first()).toBeVisible();
    await expect(page.locator('#rodape').getByRole('link', { name: 'Privacidade e proteção de dados' })).toBeVisible();
    await expectNoSeriousA11y(page);
  });
}
