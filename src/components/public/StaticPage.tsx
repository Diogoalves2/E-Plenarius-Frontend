'use client';

import { useEffect } from 'react';
import { Landmark } from 'lucide-react';
import { A11yBar, PortalLinks, useA11y, VLibras } from './Accessibility';
import { T } from './PublicShell';

/** Página institucional do portal (acessibilidade, privacidade): mesma moldura acessível. */
export function StaticPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  const a11y = useA11y();
  useEffect(() => { document.title = `${title} · E-Plenarius`; }, [title]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: T.page, color: T.ink, zoom: a11y.scale }}>
      <A11yBar a11y={a11y} label="E-PLENARIUS" />
      <header id="menu" tabIndex={-1} className="bg-white" style={{ borderBottom: `1px solid ${T.hair}` }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <Landmark size={28} color={T.accent} aria-hidden />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: T.muted }}>E-Plenarius · Portal público</p>
            <h1 className="text-2xl font-bold" style={{ letterSpacing: '-0.02em' }}>{title}</h1>
          </div>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 outline-none">
        <article className="bg-white rounded-2xl p-6 sm:p-8 static-doc" style={{ border: `1px solid ${T.hair}` }}>
          {children}
          <p className="text-xs mt-8" style={{ color: T.muted }}>Última atualização: {updated}</p>
        </article>
        <p className="mt-6 text-sm">
          <button type="button" onClick={() => history.back()} className="font-semibold hover:underline" style={{ color: T.accent }}>
            ← Voltar
          </button>
        </p>
      </main>
      <footer id="rodape" tabIndex={-1} className="bg-white" style={{ borderTop: `1px solid ${T.hair}` }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 text-xs flex flex-wrap gap-x-6 gap-y-2 justify-between" style={{ color: T.muted }}>
          <PortalLinks />
          <span>E-Plenarius · Sistema de votação para Câmaras Municipais</span>
        </div>
      </footer>
      <VLibras />
      <style>{`
        .static-doc h2 { font-size: 18px; font-weight: 700; margin: 28px 0 8px; letter-spacing: -0.01em; }
        .static-doc h2:first-child { margin-top: 0; }
        .static-doc p, .static-doc li { font-size: 15px; line-height: 1.65; color: ${T.ink2}; }
        .static-doc p + p { margin-top: 10px; }
        .static-doc ul { list-style: disc; padding-left: 22px; margin: 8px 0; }
        .static-doc li + li { margin-top: 4px; }
        .static-doc table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 14px; }
        .static-doc th, .static-doc td { text-align: left; padding: 8px 10px; border-bottom: 1px solid ${T.hair}; vertical-align: top; }
        .static-doc th { font-weight: 700; color: ${T.ink}; background: #F8FAFC; }
        .static-doc kbd { font-family: ui-monospace, monospace; font-size: 13px; background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 6px; padding: 1px 6px; }
      `}</style>
    </div>
  );
}
