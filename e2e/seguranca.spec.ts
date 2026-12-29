import { expect, test } from '@playwright/test';

test('login: formulário aparece (sem enviar)', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByPlaceholder('usuario ou nome@camara.leg.br')).toBeVisible();
  await expect(page.getByPlaceholder('Sua senha')).toHaveAttribute('type', 'password');
  await expect(page.locator('button[type="submit"]')).toBeVisible();
});

test('cabeçalhos de segurança: painel restrito não libera terceiros', async ({ request }) => {
  const r = await request.get('/login');
  const h = r.headers();
  expect(h['x-frame-options']).toBe('SAMEORIGIN');
  expect(h['x-content-type-options']).toBe('nosniff');
  const csp = h['content-security-policy'] ?? '';
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain('vlibras');
  expect(csp).not.toContain('youtube-nocookie');
});

test('cabeçalhos de segurança: portal libera só VLibras e YouTube sem cookies', async ({ request }) => {
  for (const path of ['/publico/x', '/privacidade', '/acessibilidade']) {
    const csp = (await request.get(path)).headers()['content-security-policy'] ?? '';
    expect(csp, path).toContain('https://vlibras.gov.br');
    expect(csp, path).toContain('https://www.youtube-nocookie.com');
    expect(csp.split('default-src').length - 1, `${path}: uma única política`).toBe(1);
  }
});

test('página de ata usa a política restrita', async ({ request }) => {
  const csp = (await request.get('/ata/00000000-0000-0000-0000-000000000000')).headers()['content-security-policy'] ?? '';
  expect(csp).not.toContain('vlibras');
});
