'use client';

import { useCallback, useEffect, useState } from 'react';
import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, ChevronDown, Tablet, WifiOff } from 'lucide-react';
import api from '@/lib/api';

interface Row {
  id: string; label: string; userName: string | null; online: boolean; loggedOut: boolean;
  batteryLevel: number | null; charging: boolean | null; lowBattery: boolean; appVersion: string | null;
}
interface Data { summary: { total: number; online: number; lowBattery: number }; tablets: Row[] }

/** Sinal e bateria dos tablets da câmara, para conferir antes de abrir a sessão. */
export function TabletsStatus() {
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    api.get<Data>('/monitor/chamber').then(r => setData(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30_000);
    return () => clearInterval(t);
  }, [load]);

  if (!data || data.summary.total === 0) return null;
  const { summary } = data;
  const warn = summary.lowBattery > 0;

  return (
    <div className="bg-white rounded-2xl mb-5" style={{ border: '1px solid rgba(15,23,42,0.08)' }}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex flex-wrap items-center gap-3 px-5 py-3.5 text-left" aria-expanded={open}>
        <span className="w-9 h-9 rounded-xl grid place-items-center" style={{ background: 'rgba(20,71,230,0.08)', color: '#1447E6' }}><Tablet size={17} /></span>
        <span className="text-sm font-bold" style={{ color: '#0B1220' }}>Tablets</span>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgba(5,150,105,0.1)', color: '#047857' }}>
          {summary.online} de {summary.total} online
        </span>
        {warn && (
          <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: '#FEF2F2', color: '#B91C1C' }}>
            {summary.lowBattery} com bateria baixa
          </span>
        )}
        <span className="ml-auto text-xs" style={{ color: '#64748B' }}>{open ? 'Ocultar' : 'Ver tablets'}</span>
        <ChevronDown size={16} style={{ color: '#64748B', transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
      </button>
      {open && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 px-5 pb-5">
          {data.tablets.map(t => {
            const Bat = t.charging ? BatteryCharging : t.batteryLevel == null ? BatteryMedium : t.batteryLevel <= 20 ? BatteryLow : t.batteryLevel <= 60 ? BatteryMedium : BatteryFull;
            return (
              <div key={t.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: '#F8FAFC' }}>
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: t.online ? '#10B981' : '#CBD5E1' }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate" style={{ color: t.online ? '#0B1220' : '#64748B' }}>{t.userName ?? t.label}</p>
                  <p className="text-xs" style={{ color: '#94A3B8' }}>
                    {t.label}{t.online ? '' : t.loggedOut ? ' · saiu da conta' : ' · sem sinal'}
                  </p>
                </div>
                {t.batteryLevel == null
                  ? (t.online ? <span className="text-xs" style={{ color: '#94A3B8' }}>—</span> : <WifiOff size={15} style={{ color: '#CBD5E1' }} />)
                  : (
                    <span className="flex items-center gap-1 text-sm font-bold tabular-nums" style={{ color: t.lowBattery ? '#B91C1C' : '#0B1220' }}>
                      <Bat size={17} style={{ color: t.lowBattery ? '#DC2626' : t.charging ? '#10B981' : '#64748B' }} /> {t.batteryLevel}%
                    </span>
                  )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
