'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertOctagon, AlertTriangle, BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, CheckCircle2,
  Cpu, Database, HardDrive, Info, Pause, Play, Radio, RefreshCw, ShieldAlert, Tablet, Wifi, WifiOff, Clock, Vote,
} from 'lucide-react';
import api from '@/lib/api';
import { DEFAULT_PHASES } from '@/lib/legislativo';

const BLUE = '#1447E6';
const INK = '#0B1220';
const MUTED = '#64748B';
const SOFT = '#94A3B8';
const LINE = 'rgba(15,23,42,0.08)';
const GREEN = '#059669';
const AMBER = '#D97706';
const RED = '#DC2626';
const POLL_MS = 10_000;

type Level = 'info' | 'warn' | 'error' | 'critical';
interface MonEvent { id: string; at: string; kind: string; level: Level; message: string; chamberName: string | null; ip: string | null; userName: string | null }
interface LiveS {
  id: string; chamberName: string; number: number; type: string; phase: string | null; startedAt: string | null;
  present: number; members: number; connected: number;
  voting: { number: string; title: string; votingType: string; votes: number; openedAt: string | null } | null;
}
interface TabletRow {
  id: string; code: string; label: string | null; name: string | null; chamberName: string; userName: string | null;
  lastSeenAt: string | null; lastHeartbeatAt: string | null; batteryLevel: number | null; charging: boolean | null;
  appVersion: string | null; otaUpdateId: string | null; lastScreen: string | null; chamberLive: boolean; online: boolean;
}
interface Snapshot {
  generatedAt: string;
  status: 'ok' | 'warn' | 'critical';
  alerts: { level: 'critical' | 'warn' | 'info'; message: string }[];
  system: {
    startedAt: string; uptimeSec: number; node: string;
    memory: { rss: number; heapUsed: number; heapTotal: number };
    host: { loadavg: number[]; cpus: number; totalMem: number; freeMem: number };
    eventLoopLagMs: { mean: number; p99: number; max: number };
    db: { latencyMs: number; sizeBytes: number | null; connections: number | null };
    disk: { totalBytes: number; freeBytes: number } | null;
    sockets: { total: number; authenticated: number; guests: number };
  };
  live: LiveS[];
  tablets: TabletRow[];
  events: MonEvent[];
  stats24h: { kind: string; level: Level; n: number }[];
  topIps: { ip: string; n: number; lastAt: string; kinds: string[] }[];
  timeline: { id: string; at: string; action: string; chamberName: string; userName: string | null; detail: any }[];
  groups: Record<string, string[]>;
}

const KIND: Record<string, string> = {
  erro_api: 'Erro da API', erro_processo: 'Falha do processo', api_iniciada: 'API iniciada',
  login_falhou: 'Login falhou', pin_errado: 'PIN errado', mfa_falhou: 'Código 2FA errado',
  bloqueio_tentativas: 'Bloqueio por tentativas', limite_requisicoes: 'Excesso de requisições',
  acesso_negado: 'Acesso a outra câmara', token_reutilizado: 'Token reutilizado', varredura: 'Varredura de rotas',
  upload_suspeito: 'Upload suspeito', socket_recusado: 'Conexão recusada', integridade: 'Falha de integridade',
  bateria_baixa: 'Bateria baixa', tablet_novo: 'Tablet novo',
};
const ACTION: Record<string, string> = {
  'session:started': 'Sessão iniciada', 'session:ended': 'Sessão encerrada', 'session:phase': 'Mudança de fase',
  'voting:opened': 'Votação aberta', 'voting:closed': 'Votação encerrada', 'device:requested': 'Tablet pediu aprovação',
  'chamber:suspended': 'Câmara suspensa', 'chamber:reactivated': 'Câmara reativada',
};
const LEVEL_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: '#B91C1C', bg: '#FEE2E2', label: 'Crítico' },
  error: { color: RED, bg: '#FEF2F2', label: 'Erro' },
  warn: { color: '#B45309', bg: '#FFFBEB', label: 'Atenção' },
  info: { color: '#1D4ED8', bg: '#EFF6FF', label: 'Info' },
};
const TYPE_LABEL: Record<string, string> = { ordinaria: 'Ordinária', extraordinaria: 'Extraordinária', solene: 'Solene', especial: 'Especial' };
const GROUP_TABS: [string, string][] = [['', 'Todos'], ['erros', 'Erros'], ['seguranca', 'Segurança'], ['tablets', 'Tablets'], ['sistema', 'Sistema']];

function bytes(n: number | null | undefined) {
  if (n == null) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${u[i]}`;
}
function dur(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : `${m} min`;
}
function ago(iso: string | null, now: number) {
  if (!iso) return 'nunca';
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `há ${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const phaseLabel = (p: string | null) => DEFAULT_PHASES.find(x => x.key === p)?.label ?? (p ? p : 'Sem fase');

export default function MonitoramentoPage() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [group, setGroup] = useState('');
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());
  const inflight = useRef(false);

  const load = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true; setLoading(true);
    try {
      const { data } = await api.get<Snapshot>('/monitor', { params: group ? { group } : {} });
      setData(data); setError('');
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Não foi possível consultar o monitoramento.');
    } finally { inflight.current = false; setLoading(false); }
  }, [group]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, POLL_MS);
    return () => clearInterval(t);
  }, [load, paused]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const sec24 = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of data?.stats24h ?? []) if (data?.groups.seguranca.includes(r.kind)) m.set(r.kind, (m.get(r.kind) ?? 0) + r.n);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [data]);
  const total = (pred: (r: Snapshot['stats24h'][number]) => boolean) => (data?.stats24h ?? []).filter(pred).reduce((n, r) => n + r.n, 0);
  const tabletsByChamber = useMemo(() => {
    const m = new Map<string, TabletRow[]>();
    for (const t of data?.tablets ?? []) m.set(t.chamberName, [...(m.get(t.chamberName) ?? []), t]);
    return [...m.entries()];
  }, [data]);

  const st = data?.status ?? 'ok';
  const statusUi = st === 'critical'
    ? { color: '#B91C1C', bg: '#FEE2E2', icon: <AlertOctagon size={19} />, text: 'Atenção imediata' }
    : st === 'warn'
      ? { color: '#B45309', bg: '#FEF3C7', icon: <AlertTriangle size={19} />, text: 'Requer atenção' }
      : { color: GREEN, bg: '#D1FAE5', icon: <CheckCircle2 size={19} />, text: 'Tudo funcionando' };
  const updatedSec = data ? Math.max(0, Math.round((now - new Date(data.generatedAt).getTime()) / 1000)) : null;
  const sys = data?.system;
  const diskPct = sys?.disk ? Math.round((1 - sys.disk.freeBytes / sys.disk.totalBytes) * 100) : null;

  return (
    <div className="min-h-full px-6 py-8 lg:px-9 flex flex-col gap-5" style={{ background: '#F5F6F8' }}>
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl font-bold text-[17px]" style={{ background: statusUi.bg, color: statusUi.color }}>
          {statusUi.icon} {statusUi.text}
        </div>
        <p className="text-[15px]" style={{ color: MUTED }}>
          {updatedSec == null ? 'Carregando…' : `Atualizado há ${updatedSec}s`}{paused ? ' · pausado' : ` · a cada ${POLL_MS / 1000}s`}
        </p>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setPaused(p => !p)} className="flex items-center gap-1.5 text-[15px] font-semibold px-3 py-2 rounded-lg bg-white hover:bg-slate-50"
                  style={{ border: `1px solid ${LINE}`, color: INK }}>
            {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Retomar' : 'Pausar'}
          </button>
          <button onClick={() => void load()} className="flex items-center gap-1.5 text-[15px] font-semibold px-3 py-2 rounded-lg text-white"
                  style={{ background: BLUE }}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Atualizar
          </button>
        </div>
      </div>
      {error && <p className="text-[17px] px-4 py-3 rounded-xl" style={{ background: '#FEF2F2', color: RED }}>{error}</p>}

      {/* Alertas */}
      {!!data?.alerts.length && (
        <div className="flex flex-col gap-2">
          {data.alerts.map((a, i) => (
            <div key={i} className="flex items-start gap-2.5 px-4 py-3 rounded-xl text-[17px]"
                 style={{ background: a.level === 'critical' ? '#FEE2E2' : '#FFFBEB', color: a.level === 'critical' ? '#991B1B' : '#92400E' }}>
              {a.level === 'critical' ? <AlertOctagon size={17} className="flex-shrink-0 mt-0.5" /> : <AlertTriangle size={17} className="flex-shrink-0 mt-0.5" />}
              <span>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Indicadores do sistema */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Kpi icon={<Clock size={17} />} label="API no ar" value={sys ? dur(sys.uptimeSec) : '—'}
             hint={sys ? `desde ${new Date(sys.startedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''} />
        <Kpi icon={<Cpu size={17} />} label="Memória da API" value={bytes(sys?.memory.rss)}
             hint={sys ? `atraso ${Math.round(sys.eventLoopLagMs.p99)} ms · carga ${sys.host.loadavg[0].toFixed(2)}` : ''}
             tone={sys && sys.eventLoopLagMs.p99 > 200 ? AMBER : undefined} />
        <Kpi icon={<Database size={17} />} label="Banco de dados" value={sys ? `${sys.db.latencyMs} ms` : '—'}
             hint={sys ? `${bytes(sys.db.sizeBytes)} · ${sys.db.connections ?? '—'} conexões` : ''}
             tone={sys && sys.db.latencyMs > 300 ? AMBER : undefined} />
        <Kpi icon={<HardDrive size={17} />} label="Disco" value={diskPct == null ? '—' : `${diskPct}% usado`}
             hint={sys?.disk ? `${bytes(sys.disk.freeBytes)} livres` : ''} tone={diskPct != null && diskPct > 90 ? RED : undefined} />
        <Kpi icon={<Radio size={17} />} label="Conexões ao vivo" value={sys ? String(sys.sockets.total) : '—'}
             hint={sys ? `${sys.sockets.authenticated} com login · ${sys.sockets.guests} telão/público` : ''} />
        <Kpi icon={<ShieldAlert size={17} />} label="Segurança (24 h)" value={data ? String(sec24.reduce((n, [, v]) => n + v, 0)) : '—'}
             hint={data ? `${total(r => r.level === 'error' || r.level === 'critical')} erro(s)/crítico(s)` : ''}
             tone={total(r => r.level === 'critical') ? RED : undefined} />
      </div>

      {/* Sessões ao vivo */}
      <Card title="Sessões ao vivo" icon={<Radio size={16} />} count={data?.live.length}>
        {!data ? <Skeleton /> : data.live.length === 0 ? (
          <Empty text="Nenhuma sessão em andamento agora." />
        ) : (
          <div className="grid md:grid-cols-2 gap-3 p-4">
            {data.live.map(s => (
              <div key={s.id} className="rounded-xl p-4" style={{ border: `1px solid ${LINE}` }}>
                <div className="flex items-start gap-2">
                  <span className="relative flex w-2.5 h-2.5 mt-1.5 flex-shrink-0">
                    <span className="absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping" style={{ background: RED }} />
                    <span className="relative inline-flex rounded-full w-2.5 h-2.5" style={{ background: RED }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-bold" style={{ color: INK }}>{s.chamberName}</p>
                    <p className="text-[15px]" style={{ color: MUTED }}>
                      {s.number}ª Sessão {TYPE_LABEL[s.type] ?? s.type} · {phaseLabel(s.phase)} · {s.startedAt ? `iniciada ${ago(s.startedAt, now)}` : ''}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <Mini label="Presentes" value={`${s.present}/${s.members}`} />
                  <Mini label="Conectados ao vivo" value={String(s.connected)} />
                </div>
                {s.voting && (
                  <div className="mt-2.5 rounded-lg px-3 py-2 flex items-center gap-2 text-[15px]" style={{ background: '#EFF6FF', color: '#1E40AF' }}>
                    <Vote size={17} className="flex-shrink-0" />
                    <span className="min-w-0 truncate"><b>Votando {s.voting.number}</b> — {s.voting.title}</span>
                    <span className="ml-auto flex-shrink-0 font-bold">{s.voting.votes} voto(s)</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Tablets */}
      <Card title="Tablets" icon={<Tablet size={16} />} count={data?.tablets.length}
            action={data && <span className="text-[15px]" style={{ color: MUTED }}>{data.tablets.filter(t => t.online).length} online agora</span>}>
        {!data ? <Skeleton /> : data.tablets.length === 0 ? <Empty text="Nenhum tablet aprovado." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left" style={{ minWidth: 860 }}>
              <thead>
                <tr className="text-[14px] font-bold uppercase" style={{ color: SOFT, letterSpacing: '0.08em' }}>
                  {['Tablet', 'Vereador', 'Sinal', 'Bateria', 'App', 'Tela atual'].map((h, i) => (
                    <th key={h} className={`py-2.5 ${i === 0 ? 'pl-5' : ''}`} style={{ borderBottom: `1px solid ${LINE}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tabletsByChamber.map(([chamber, list]) => (
                  <ChamberRows key={chamber} chamber={chamber} list={list} now={now} />
                ))}
              </tbody>
            </table>
            {data.tablets.every(t => t.batteryLevel == null) && (
              <p className="text-[15px] px-5 py-3" style={{ color: SOFT, borderTop: `1px solid ${LINE}` }}>
                A leitura de bateria chega com a próxima versão do aplicativo (APK). Sinal, versão e tela já são monitorados.
              </p>
            )}
          </div>
        )}
      </Card>

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        {/* Eventos */}
        <div className="xl:col-span-2">
          <Card title="Eventos" icon={<Activity size={16} />}
                action={
                  <div className="flex rounded-lg p-0.5" style={{ background: '#F1F5F9' }}>
                    {GROUP_TABS.map(([g, l]) => (
                      <button key={g} onClick={() => setGroup(g)} className="px-2.5 py-1 rounded-md text-[16px] font-semibold"
                              style={group === g ? { background: '#fff', color: INK, boxShadow: '0 1px 2px rgba(15,23,42,0.08)' } : { color: MUTED }}>{l}</button>
                    ))}
                  </div>
                }>
            {!data ? <Skeleton rows={6} /> : data.events.length === 0 ? <Empty text="Nenhum evento registrado." /> : (
              <div className="max-h-[560px] overflow-y-auto">
                {data.events.map((e, i) => {
                  const ls = LEVEL_STYLE[e.level] ?? LEVEL_STYLE.info;
                  return (
                    <div key={e.id} className="flex items-start gap-3 px-5 py-3" style={{ borderTop: i ? `1px solid ${LINE}` : undefined }}>
                      <span className="text-[14px] font-bold px-2 py-0.5 rounded-md flex-shrink-0 mt-0.5 w-[84px] text-center" style={{ color: ls.color, background: ls.bg }}>{ls.label}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[17px] leading-snug" style={{ color: INK }}>
                          <b>{KIND[e.kind] ?? e.kind}</b> · {e.message}
                        </p>
                        <p className="text-[15px] mt-0.5" style={{ color: SOFT }}>
                          {[e.chamberName, e.userName, e.ip && `IP ${e.ip}`].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </div>
                      <span className="text-[15px] flex-shrink-0 tabular-nums" style={{ color: MUTED }} title={new Date(e.at).toLocaleString('pt-BR')}>
                        {ago(e.at, now)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          {/* Segurança 24h */}
          <Card title="Segurança nas últimas 24 h" icon={<ShieldAlert size={16} />}>
            {!data ? <Skeleton rows={3} /> : sec24.length === 0 ? <Empty text="Nenhuma tentativa suspeita." tone={GREEN} /> : (
              <div className="p-4 flex flex-col gap-1.5">
                {sec24.map(([k, n]) => (
                  <div key={k} className="flex items-center gap-2 text-[17px]">
                    <span style={{ color: INK }}>{KIND[k] ?? k}</span>
                    <span className="ml-auto font-bold tabular-nums" style={{ color: ['token_reutilizado', 'integridade'].includes(k) ? RED : INK }}>{n}</span>
                  </div>
                ))}
              </div>
            )}
            {!!data?.topIps.length && (
              <div style={{ borderTop: `1px solid ${LINE}` }}>
                <p className="text-[14px] font-bold uppercase px-4 pt-3 pb-1" style={{ color: SOFT, letterSpacing: '0.08em' }}>Origens mais ativas</p>
                {data.topIps.map(r => (
                  <div key={r.ip} className="flex items-center gap-2 px-4 py-2 text-[16px]">
                    <code className="font-mono" style={{ color: INK }}>{r.ip}</code>
                    <span className="truncate" style={{ color: SOFT }}>{r.kinds.map(k => KIND[k] ?? k).join(', ')}</span>
                    <span className="ml-auto font-bold tabular-nums" style={{ color: r.n >= 20 ? RED : INK }}>{r.n}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Linha do tempo */}
          <Card title="Atividade das câmaras (24 h)" icon={<Clock size={16} />}>
            {!data ? <Skeleton rows={4} /> : data.timeline.length === 0 ? <Empty text="Sem atividade nas últimas 24 h." /> : (
              <div className="max-h-[380px] overflow-y-auto py-1">
                {data.timeline.map(t => (
                  <div key={t.id} className="flex gap-3 px-4 py-2">
                    <span className="text-[15px] tabular-nums flex-shrink-0 pt-0.5" style={{ color: SOFT }}>{hhmm(t.at)}</span>
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold" style={{ color: INK }}>
                        {ACTION[t.action] ?? t.action}{t.detail?.number ? ` · ${t.detail.number}` : ''}
                      </p>
                      <p className="text-[15px] truncate" style={{ color: MUTED }}>{[t.chamberName, t.userName].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function ChamberRows({ chamber, list, now }: { chamber: string; list: TabletRow[]; now: number }) {
  return (
    <>
      <tr><td colSpan={6} className="pl-5 pt-3 pb-1 text-[15px] font-bold" style={{ color: MUTED }}>{chamber}</td></tr>
      {list.map(t => {
        const lowBat = t.batteryLevel != null && t.batteryLevel <= 20 && !t.charging;
        const Bat = t.charging ? BatteryCharging : t.batteryLevel == null ? BatteryMedium : t.batteryLevel <= 20 ? BatteryLow : t.batteryLevel <= 60 ? BatteryMedium : BatteryFull;
        return (
          <tr key={t.id} style={{ borderBottom: `1px solid ${LINE}` }}>
            <td className="py-2.5 pl-5">
              <p className="text-[17px] font-semibold" style={{ color: INK }}>{t.label || t.name || 'Tablet'}</p>
              <p className="text-[15px] font-mono" style={{ color: SOFT }}>{t.code}</p>
            </td>
            <td className="py-2.5 text-[17px]" style={{ color: INK }}>{t.userName ?? '—'}</td>
            <td className="py-2.5">
              <span className="flex items-center gap-1.5 text-[16px] font-semibold"
                    style={{ color: t.online ? GREEN : t.chamberLive && t.lastHeartbeatAt ? RED : SOFT }}>
                {t.online ? <Wifi size={17} /> : <WifiOff size={17} />}
                {t.online ? 'Online' : 'Offline'}
              </span>
              <p className="text-[15px]" style={{ color: SOFT }}>{ago(t.lastHeartbeatAt ?? t.lastSeenAt, now)}</p>
            </td>
            <td className="py-2.5">
              {t.batteryLevel == null ? <span className="text-[16px]" style={{ color: SOFT }}>—</span> : (
                <span className="flex items-center gap-1.5 text-[17px] font-semibold" style={{ color: lowBat ? RED : INK }}>
                  <Bat size={17} style={{ color: lowBat ? RED : t.charging ? GREEN : MUTED }} /> {t.batteryLevel}%
                </span>
              )}
            </td>
            <td className="py-2.5">
              <p className="text-[16px]" style={{ color: INK }}>{t.appVersion ?? '—'}</p>
              <p className="text-[14px] font-mono" style={{ color: SOFT }} title={t.otaUpdateId ?? ''}>{t.otaUpdateId ? `OTA ${t.otaUpdateId.slice(0, 8)}` : ''}</p>
            </td>
            <td className="py-2.5 pr-5 text-[16px] font-mono" style={{ color: MUTED }}>{t.lastScreen ?? '—'}</td>
          </tr>
        );
      })}
    </>
  );
}

function Card({ title, icon, count, action, children }: { title: string; icon?: React.ReactNode; count?: number; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl overflow-hidden" style={{ border: `1px solid ${LINE}` }}>
      <div className="flex items-center gap-2 px-5 py-3.5" style={{ borderBottom: `1px solid ${LINE}` }}>
        {icon && <span style={{ color: BLUE }}>{icon}</span>}
        <h3 className="text-[17px] font-bold" style={{ color: INK }}>{title}</h3>
        {count != null && <span className="text-[15px] font-bold px-2 py-0.5 rounded-full" style={{ background: '#F1F5F9', color: MUTED }}>{count}</span>}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function Kpi({ icon, label, value, hint, tone }: { icon: React.ReactNode; label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4" style={{ border: `1px solid ${tone ? `${tone}55` : LINE}` }}>
      <p className="flex items-center gap-1.5 text-[15px] font-semibold" style={{ color: tone ?? MUTED }}>{icon}{label}</p>
      <p className="text-[28px] font-extrabold mt-1.5 leading-none" style={{ color: tone ?? INK, letterSpacing: '-0.02em' }}>{value}</p>
      {hint && <p className="text-[15px] mt-1.5 truncate" style={{ color: SOFT }}>{hint}</p>}
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg px-3 py-2" style={{ background: '#F4F6F9' }}>
      <p className="text-[22px] font-extrabold leading-none" style={{ color: INK }}>{value}</p>
      <p className="text-[15px] mt-1" style={{ color: MUTED }}>{label}</p>
    </div>
  );
}

function Empty({ text, tone }: { text: string; tone?: string }) {
  return (
    <div className="py-10 flex flex-col items-center gap-2">
      {tone ? <CheckCircle2 size={22} style={{ color: tone }} /> : <Info size={22} style={{ color: '#CBD5E1' }} />}
      <p className="text-[17px]" style={{ color: MUTED }}>{text}</p>
    </div>
  );
}

function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="p-5 flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="h-4 rounded animate-pulse" style={{ background: '#F1F5F9', width: `${90 - i * 12}%` }} />)}
    </div>
  );
}

