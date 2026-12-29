'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { useAuth } from '@/contexts/AuthContext';
import { Building2, Settings, LogOut, LayoutDashboard, Activity } from 'lucide-react';

const SYSTEM_LOGO_KEY = 'system_logo_url';

const NAV = [
  { label: 'Visão Geral',    href: '/superadmin',              icon: LayoutDashboard, exact: true },
  { label: 'Câmaras',        href: '/superadmin/camaras',      icon: Building2,       exact: false },
  { label: 'Monitoramento',  href: '/superadmin/monitoramento', icon: Activity,     exact: false },
  { label: 'Configurações',  href: '/superadmin/configuracoes', icon: Settings,       exact: false },
];

const SIDEBAR_BG   = 'linear-gradient(180deg, #08090C 0%, #050608 100%)';
const SIDEBAR_TEXT = 'rgba(255,255,255,0.6)';
const ACTIVE_BG    = 'rgba(79,123,255,0.16)';
const ACTIVE_TEXT  = '#FFFFFF';
const HOVER_BG     = 'rgba(255,255,255,0.05)';

export default function SuperadminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [systemLogo, setSystemLogo] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'superadmin') router.push('/dashboard');
  }, [user, loading, router]);

  useEffect(() => {
    const update = () => { try { setSystemLogo(localStorage.getItem(SYSTEM_LOGO_KEY)); } catch { /* sem armazenamento */ } };
    update();
    // Fonte da verdade é o servidor (navegador novo não tem a cópia local)
    const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
    fetch(`${API_URL}/upload/system-logo`).then(r => r.json()).then(({ url }) => {
      const full = url ? `${API_URL.replace(/\/api\/?$/, '')}${url}` : null;
      try { full ? localStorage.setItem(SYSTEM_LOGO_KEY, full) : localStorage.removeItem(SYSTEM_LOGO_KEY); } catch { /* sem armazenamento */ }
      setSystemLogo(full);
    }).catch(() => {});
    window.addEventListener('system-logo-changed', update);
    return () => window.removeEventListener('system-logo-changed', update);
  }, []);

  if (loading || !user) {
    return <BrandLoader />;
  }

  function isActive(item: typeof NAV[0]) {
    return item.exact ? pathname === item.href : pathname.startsWith(item.href);
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#F6F7F9' }}>
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col h-full" style={{ background: SIDEBAR_BG, borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Logo */}
        <div className="flex-shrink-0 flex flex-col gap-1"
             style={{ padding: '10px 12px 8px', borderBottom: 'rgba(255,255,255,0.08) 1px solid' }}>
          {systemLogo
            ? <img src={systemLogo} alt="Logo" style={{ width: '100%', maxHeight: 36, objectFit: 'contain' }} />
            : <Brasao size={36} color="#63A0FF" />}
          <div className="font-mono-jet text-[9px] font-bold text-right" style={{ color: '#63A0FF', letterSpacing: '0.2em' }}>SUPERADMIN</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5">
          {NAV.map((item) => {
            const active = isActive(item);
            return (
              <Link key={item.href} href={item.href}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    style={{ background: active ? ACTIVE_BG : 'transparent', color: active ? ACTIVE_TEXT : SIDEBAR_TEXT }}
                    onMouseEnter={e => { if (!active) { e.currentTarget.style.background = HOVER_BG; e.currentTarget.style.color = '#fff'; } }}
                    onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = SIDEBAR_TEXT; } }}>
                <item.icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User / Logout */}
        <div className="px-3 py-4 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-semibold truncate text-white">{user.name}</p>
            <p className="text-xs truncate mt-0.5" style={{ color: SIDEBAR_TEXT }}>{user.email}</p>
          </div>
          <button onClick={logout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  style={{ color: SIDEBAR_TEXT }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; e.currentTarget.style.color = '#fca5a5'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = SIDEBAR_TEXT; }}>
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 bg-white"
                style={{ borderBottom: '1px solid rgba(15,23,42,0.08)' }}>
          <h1 className="font-tight font-semibold text-sm" style={{ color: '#0B1220' }}>
            {NAV.find(n => isActive(n))?.label ?? 'Painel'}
          </h1>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

function Brasao({ size = 40, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="40" cy="40" r="38" stroke={color} strokeWidth="1.5" />
      <circle cx="40" cy="40" r="32" fill="none" stroke={color} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.5" />
      <path d="M40 18 L44.5 32 L59 32 L47.2 40.5 L51.8 54.5 L40 46 L28.2 54.5 L32.8 40.5 L21 32 L35.5 32 Z" fill={color} opacity="0.92" />
      <path d="M14 56 L66 56" stroke={color} strokeWidth="1.2" opacity="0.6" />
    </svg>
  );
}
