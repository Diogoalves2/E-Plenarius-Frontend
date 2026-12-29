import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Câmara usada nos testes do portal (só leitura). */
export const CHAMBER_SLUG = process.env.E2E_CHAMBER_SLUG ?? 'camara-municipal-de-emas';

/** Falhas de acessibilidade graves (axe-core, regras WCAG 2.1 A/AA). */
export async function expectNoSeriousA11y(page: Page, exclude: string[] = []) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  for (const sel of ['[vw]', ...exclude]) builder = builder.exclude(sel); // widget do VLibras é de terceiros
  const { violations } = await builder.analyze();
  const serious = violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
  const report = serious.map(v => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join('\n  ')}`).join('\n');
  expect(serious.length, `Acessibilidade:\n${report}`).toBe(0);
}

/** Abre o portal pela URL amigável e espera o redirecionamento para o id da câmara. */
export async function openPortal(page: Page, path = '') {
  await page.goto(`/publico/${CHAMBER_SLUG}${path}`);
  await page.waitForURL(/\/publico\/[0-9a-f-]{36}/);
  await expect(page.locator('header h1')).not.toHaveText(/^\s*$/);
}
