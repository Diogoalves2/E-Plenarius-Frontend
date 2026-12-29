/** @type {import('next').NextConfig} */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const API_ORIGIN = new URL(API_URL).origin;
const WS_ORIGIN = API_ORIGIN.replace(/^http/, 'ws');
const isDev = process.env.NODE_ENV !== 'production';

// Lista fechada de origens: um script injetado (XSS) não consegue mandar dados para
// servidor de terceiro nem carregar código de fora.
// Portal público: além do básico, libera o VLibras (tradutor de Libras do governo federal)
// e o player do YouTube (modo sem cookies) da transmissão ao vivo.
// vlibras.gov.br redireciona os arquivos para o repositório oficial do governo no jsDelivr
const VLIBRAS = 'https://vlibras.gov.br https://*.vlibras.gov.br https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/';
const YT_FRAME = 'https://www.youtube-nocookie.com https://www.youtube.com';

function buildCsp(pub) {
  return [
    "default-src 'self'",
    // Next injeta scripts inline de inicialização; 'unsafe-eval' só no modo dev (hot reload).
    // O VLibras roda um avatar em WebAssembly ('wasm-unsafe-eval').
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${pub ? ` ${VLIBRAS} 'wasm-unsafe-eval'` : ''}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com${pub ? ` ${VLIBRAS}` : ''}`,
    `font-src 'self' data: https://fonts.gstatic.com${pub ? ` ${VLIBRAS}` : ''}`,
    `img-src 'self' data: blob: ${API_ORIGIN} https://img.youtube.com https://i.ytimg.com${pub ? ` ${VLIBRAS}` : ''}`,
    `media-src 'self' blob: ${API_ORIGIN}${pub ? ` ${VLIBRAS}` : ''}`,
    `connect-src 'self' ${API_ORIGIN} ${WS_ORIGIN}${pub ? ` ${VLIBRAS}` : ''}`,
    `frame-src 'self' blob: ${API_ORIGIN}${pub ? ` ${YT_FRAME} ${VLIBRAS}` : ''}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');
}
const csp = buildCsp(false);
const cspPublic = buildCsp(true);

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];
const PUBLIC_PATHS = 'publico|privacidade|acessibilidade';

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: `/:path((?!(?:${PUBLIC_PATHS})(?:/|$)).*)`, headers: [{ key: 'Content-Security-Policy', value: csp }] },
      { source: `/:base(${PUBLIC_PATHS})/:path*`, headers: [{ key: 'Content-Security-Policy', value: cspPublic }] },
    ];
  },
};

module.exports = nextConfig;
