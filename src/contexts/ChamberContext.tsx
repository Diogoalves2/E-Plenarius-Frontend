'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import api from '@/lib/api';
import { SESSION_CHANGED_EVENT } from '@/lib/sessionTitle';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') ?? 'http://localhost:3001';

export interface ChamberInfo {
  id: string;
  name: string;
  /** Segunda linha abaixo do nome (ex.: "Casa Manoel Dias Neto"). */
  subtitle: string | null;
  city: string;
  state: string;
  slug: string;
  /** Biênio (para o nome completo da sessão). */
  bienioInicio: number | null;
  bienioFim: number | null;
  anoBienio: number | null;
  /** URL absoluta do brasão/logo, já pronta para <img>. */
  logo: string | null;
  /** Há sessão em andamento agora (atualizado a cada 30 s). */
  live: boolean;
  /** Início da sessão em andamento (ISO) — para avisar sessão esquecida aberta. */
  liveSince: string | null;
}

const ChamberContext = createContext<ChamberInfo | null>(null);

/** Câmara do usuário logado: buscada uma vez e compartilhada por todo o painel. */
export function ChamberProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [chamber, setChamber] = useState<Omit<ChamberInfo, 'live' | 'liveSince'> | null>(null);
  const [live, setLive] = useState(false);
  const [liveSince, setLiveSince] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.chamberId) { setChamber(null); return; }
    api.get(`/chambers/${user.chamberId}`)
      .then(({ data }) => setChamber({
        id: data.id, name: data.name, subtitle: data.subtitle ?? null, city: data.city, state: data.state, slug: data.slug,
        bienioInicio: data.bienioInicio ?? null, bienioFim: data.bienioFim ?? null, anoBienio: data.anoBienio ?? null,
        logo: data.logoUrl ? `${API_BASE}${data.logoUrl}` : null,
      }))
      .catch(() => {});
  }, [user?.chamberId]);

  useEffect(() => {
    if (!user?.chamberId) return;
    const check = () => api.get(`/sessions/active/${user.chamberId}`)
      .then(({ data }) => { setLive(!!data?.id); setLiveSince(data?.id ? data.startedAt ?? data.createdAt ?? null : null); })
      .catch(() => {});
    check();
    // Sessão aberta/encerrada em outro aparelho: aparece em até 15 s; neste navegador, na hora
    const id = setInterval(check, 15_000);
    window.addEventListener(SESSION_CHANGED_EVENT, check);
    return () => { clearInterval(id); window.removeEventListener(SESSION_CHANGED_EVENT, check); };
  }, [user?.chamberId]);

  useEffect(() => {
    if (chamber) document.title = `${chamber.name} · Painel E-Plenarius`;
  }, [chamber]);

  return <ChamberContext.Provider value={chamber ? { ...chamber, live, liveSince } : null}>{children}</ChamberContext.Provider>;
}

export function useChamber() {
  return useContext(ChamberContext);
}
