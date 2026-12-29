'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Contrast, Accessibility as AccessIcon } from 'lucide-react';

/**
 * Acessibilidade do portal público (eMAG 3.1 / Lei 13.146/2015):
 * atalhos de teclado (Alt+1 conteúdo, Alt+2 menu, Alt+3 rodapé), alto contraste,
 * tamanho do texto e tradução para Libras pelo VLibras (governo federal).
 * As preferências ficam só neste navegador (localStorage), sem cookie e sem servidor.
 */

const KEY = 'ep_a11y';
const STEPS = [1, 1.1, 1.2, 1.35];

export interface A11yPrefs {
  scale: number;
  contrast: boolean;
  bigger: () => void;
  smaller: () => void;
  reset: () => void;
  toggleContrast: () => void;
}

export function useA11y(): A11yPrefs {
  const [step, setStep] = useState(0);
  const [contrast, setContrast] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (Number.isInteger(v.step) && v.step >= 0 && v.step < STEPS.length) setStep(v.step);
      if (v.contrast === true) setContrast(true);
    } catch { /* sem armazenamento */ }
  }, []);

  const save = useCallback((s: number, c: boolean) => {
    try { localStorage.setItem(KEY, JSON.stringify({ step: s, contrast: c })); } catch { /* sem armazenamento */ }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('a11y-contrast', contrast);
    return () => document.documentElement.classList.remove('a11y-contrast');
  }, [contrast]);

  return {
    scale: STEPS[step],
    contrast,
    bigger: () => { const s = Math.min(STEPS.length - 1, step + 1); setStep(s); save(s, contrast); },
    smaller: () => { const s = Math.max(0, step - 1); setStep(s); save(s, contrast); },
    reset: () => { setStep(0); save(0, contrast); },
    toggleContrast: () => { const c = !contrast; setContrast(c); save(step, c); },
  };
}

/** Barra de acessibilidade (topo de todas as páginas do portal). */
export function A11yBar({ a11y, label = 'PORTAL DA TRANSPARÊNCIA' }: { a11y: A11yPrefs; label?: string }) {
  const btn = 'px-2 h-7 rounded-md font-bold hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div style={{ background: '#0B1220', color: '#CBD5E1' }} className="a11y-bar">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-9 py-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
        <nav aria-label="Atalhos de acessibilidade" className="flex flex-wrap items-center gap-x-3">
          <a href="#conteudo" accessKey="1" className="hover:underline">Ir para o conteúdo <kbd className="opacity-60">[1]</kbd></a>
          <a href="#menu" accessKey="2" className="hover:underline hidden sm:inline">Ir para o menu <kbd className="opacity-60">[2]</kbd></a>
          <a href="#rodape" accessKey="3" className="hover:underline hidden sm:inline">Ir para o rodapé <kbd className="opacity-60">[3]</kbd></a>
        </nav>
        <span className="hidden lg:inline font-semibold tracking-wide" style={{ color: '#94A3B8' }}>{label}</span>
        <div className="ml-auto flex items-center gap-1" role="group" aria-label="Ajustes de leitura">
          <Link href="/acessibilidade" aria-label="Acessibilidade" className="flex items-center gap-1 px-2 h-7 rounded-md hover:bg-white/10">
            <AccessIcon size={14} aria-hidden /> <span className="hidden sm:inline">Acessibilidade</span>
          </Link>
          <button type="button" onClick={a11y.toggleContrast} aria-pressed={a11y.contrast} aria-label="Alto contraste" className={`${btn} flex items-center gap-1`}>
            <Contrast size={14} aria-hidden /> <span className="hidden sm:inline">Alto contraste</span>
          </button>
          <button type="button" onClick={a11y.smaller} className={btn} aria-label="A− Diminuir o texto" title="Diminuir o texto">A−</button>
          <button type="button" onClick={a11y.reset} className={btn} aria-label="A Tamanho normal do texto" title="Tamanho normal do texto">A</button>
          <button type="button" onClick={a11y.bigger} className={btn} aria-label="A+ Aumentar o texto" title="Aumentar o texto">A+</button>
        </div>
      </div>
    </div>
  );
}

declare global {
  interface Window { VLibras?: { Widget: new (url: string) => unknown } }
}

/** Botão do VLibras (tradução do conteúdo para Libras), carregado do servidor oficial. */
export function VLibras() {
  useEffect(() => {
    // O plugin se monta no evento "load" da janela; numa página já carregada (navegação
    // interna) o evento é disparado à mão depois de criar o widget.
    const start = () => {
      try {
        if (!window.VLibras) return;
        new window.VLibras.Widget('https://vlibras.gov.br/app');
        const onload = (window as unknown as { onload?: (() => void) | null }).onload;
        if (document.readyState === 'complete' && typeof onload === 'function') onload();
      } catch { /* serviço indisponível */ }
    };
    if (window.VLibras) { start(); return; }
    const existing = document.getElementById('vlibras-plugin') as HTMLScriptElement | null;
    if (existing) { existing.addEventListener('load', start, { once: true }); return; }
    const s = document.createElement('script');
    s.id = 'vlibras-plugin';
    s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    s.async = true;
    s.addEventListener('load', start, { once: true });
    document.body.appendChild(s);
  }, []);

  // Marcação exigida pelo plugin (atributos vw*)
  return (
    <div {...{ vw: '' }} className="enabled">
      <div {...{ 'vw-access-button': '' }} className="active" />
      <div {...{ 'vw-plugin-wrapper': '' }}>
        <div className="vw-plugin-top-wrapper" />
      </div>
    </div>
  );
}

/** Rodapé com os links institucionais do portal. */
export function PortalLinks() {
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      <Link href="/acessibilidade" className="hover:underline">Acessibilidade</Link>
      <Link href="/privacidade" className="hover:underline">Privacidade e proteção de dados</Link>
    </span>
  );
}
