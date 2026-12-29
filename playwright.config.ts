import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de navegador do frontend (Playwright).
 * Só LEITURA: abrem páginas públicas e conferem tela, acessibilidade e cabeçalhos de segurança.
 * Nunca enviam login, voto ou formulário (a API usada é a de produção, que é imutável).
 *
 *   E2E_BASE_URL=https://e-plenarius-frontend.vercel.app npm run test:e2e   → site publicado
 *   npm run build && npm run test:e2e   → `next start` local (porta 3200). As páginas do portal
 *     dependem da API, que pelo CORS só responde ao domínio de produção: localmente passam só
 *     as páginas institucionais e os testes de cabeçalho.
 */
const PORT = 3200;
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testMatch: /portal|institucional/ },
  ],
  webServer: external ? undefined : {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
