'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertOctagon, AlertTriangle, BatteryCharging, CheckCircle2, Cpu, Database, HardDrive, Info,
  KeyRound, Lock, LogOut, MonitorSmartphone, Pause, Play, Radio, RefreshCw, ScanSearch, Server, ShieldAlert,
  ShieldCheck, Tablet, Users, Vote, Wifi, WifiOff, Zap, Clock, Gavel, Power, Ban, FileWarning, Fingerprint,
} from 'lucide-react';
import api from '@/lib/api';
import { DEFAULT_PHASES } from '@/lib/legislativo';

// ── Paleta ────────────────────────────────────────────────────────────────
const NAVY = '#071233';
const BLUE = '#1447E6';
const INK = '#0B1220';
const MUTED = '#5B6B82';
const SOFT = '#94A3B8';
const LINE = 'rgba(15,23,42,0.07)';
const GREEN = '#10B981';
const GREEN_D = '#047857';
const AMBER = '#F59E0B';
const AMBER_D = '#B45309';
const RED = '#EF4444';
const RED_D = '#B91C1C';
const CYAN = '#22D3EE';
const POLL_MS = 10_000;
const SHADOW = '0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -12px rgba(15,23,42,0.10)';

type Level = 'info' | 'warn' | 'error' | 'critical';
interface MonEvent { id: string; at: string; kind: string; level: Level; message: string; chamberName: string | null; ip: string | null; userName: string | null }
interface LiveS {
  id: string; chamberName: string; number: number; type: string; phase: string | null; startedAt: string | null;
  present: number; members: number; connected: number; connectedGuests?: number; connectedSockets?: number;
  voting: { number: string; title: string; votingType: string; votes: number; openedAt: string | null } | null;
}
interface TabletRow {
  id: string; code: string; label: string | null; name: string | null; chamberName: string; userName: string | null;
  lastSeenAt: string | null; lastHeartbeatAt: string | null; batteryLevel: number | null; charging: boolean | null;
  appVersion: string | null; otaUpdateId: string | null; lastScreen: string | null; chamberLive: boolean; online: boolean;
  loggedOut?: boolean; loggedOutAt?: string | null;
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
    sockets: { total: number; authenticated: number; guests: number; people?: number };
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
const KIND_ICON: Record<string, React.ComponentType<{ size?: number }>> = {
  erro_api: Server, erro_processo: Power, api_iniciada: Zap, login_falhou: KeyRound, pin_errado: KeyRound,
  mfa_falhou: Fingerprint, bloqueio_tentativas: Lock, limite_requisicoes: Activity, acesso_negado: Ban,
  token_reutilizado: AlertOctagon, varredura: ScanSearch, upload_suspeito: FileWarning, socket_recusado: WifiOff,
  integridade: ShieldAlert, bateria_baixa: BatteryCharging, tablet_novo: Tablet,
};
const ACTION: Record<string, string> = {
  'session:started': 'Sessão iniciada', 'session:ended': 'Sessão encerrada', 'session:phase': 'Mudança de fase',
  'voting:opened': 'Votação aberta', 'voting:closed': 'Votação encerrada', 'device:requested': 'Tablet pediu aprovação',
  'chamber:suspended': 'Câmara suspensa', 'chamber:reactivated': 'Câmara reativada',
};
const ACTION_COLOR = (a: string) =>
  a.startsWith('voting') ? BLUE : a === 'session:started' ? GREEN : a === 'session:ended' ? MUTED
    : a === 'chamber:suspended' ? RED : a.startsWith('device') ? AMBER : '#8B5CF6';
const LEVEL_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: RED_D, bg: '#FEE2E2', label: 'Crítico' },
  error: { color: '#DC2626', bg: '#FEF2F2', label: 'Erro' },
  warn: { color: AMBER_D, bg: '#FEF3C7', label: 'Atenção' },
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
function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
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
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const phaseLabel = (p: string | null) => DEFAULT_PHASES.find(x => x.key === p)?.label ?? (p ? p : 'Sem fase');

function tabletState(t: TabletRow) {
  if (t.online) return { key: 'online', label: 'Online', color: GREEN, dark: GREEN_D, bg: '#ECFDF5', Icon: Wifi };
  if (t.loggedOut) return { key: 'saiu', label: 'Desconectado', color: SOFT, dark: MUTED, bg: '#F1F5F9', Icon: LogOut };
  if (t.chamberLive && t.lastHeartbeatAt) return { key: 'sem_sinal', label: 'Sem sinal', color: RED, dark: RED_D, bg: '#FEF2F2', Icon: WifiOff };
  return { key: 'offline', label: 'Offline', color: '#CBD5E1', dark: SOFT, bg: '#F8FAFC', Icon: WifiOff };
}

const CSS = `
@keyframes monRise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
@keyframes monPing { 0% { transform: scale(1); opacity: .55 } 80%,100% { transform: scale(2.6); opacity: 0 } }
@keyframes monSweep { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
@keyframes monBreath { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
.mon-rise { animation: monRise .5s cubic-bezier(.2,.7,.2,1) both }
.mon-scroll::-webkit-scrollbar { width: 8px } .mon-scroll::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 8px }
`;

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
  const secTotal = sec24.reduce((n, [, v]) => n + v, 0);
  const total = (pred: (r: Snapshot['stats24h'][number]) => boolean) => (data?.stats24h ?? []).filter(pred).reduce((n, r) => n + r.n, 0);
  const tabletsByChamber = useMemo(() => {
    const m = new Map<string, TabletRow[]>();
    for (const t of data?.tablets ?? []) m.set(t.chamberName, [...(m.get(t.chamberName) ?? []), t]);
    return [...m.entries()];
  }, [data]);
  const tabletCount = useMemo(() => {
    const c = { online: 0, saiu: 0, sem_sinal: 0, offline: 0, lowBat: 0 };
    for (const t of data?.tablets ?? []) {
      c[tabletState(t).key as keyof typeof c]++;
      if (t.online && t.batteryLevel != null && t.batteryLevel <= 20 && !t.charging) c.lowBat++;
    }
    return c;
  }, [data]);

  const st = data?.status ?? 'ok';
  const statusUi = st === 'critical'
    ? { color: RED, glow: 'rgba(239,68,68,0.45)', Icon: AlertOctagon, text: 'Atenção imediata', sub: 'Há eventos críticos que precisam ser verificados agora.' }
    : st === 'warn'
      ? { color: AMBER, glow: 'rgba(245,158,11,0.40)', Icon: AlertTriangle, text: 'Requer atenção', sub: 'O sistema está no ar, mas alguns pontos merecem cuidado.' }
      : { color: GREEN, glow: 'rgba(16,185,129,0.40)', Icon: ShieldCheck, text: 'Tudo funcionando', sub: 'API, banco de dados e conexões operando normalmente.' };
  const updatedSec = data ? Math.max(0, Math.round((now - new Date(data.generatedAt).getTime()) / 1000)) : null;
  const sys = data?.system;
  const diskPct = sys?.disk ? Math.round((1 - sys.disk.freeBytes / sys.disk.totalBytes) * 100) : null;
  const memPct = sys ? Math.round((sys.memory.rss / (1.5 * 1024 ** 3)) * 100) : null;
  const people = sys ? (sys.sockets.people ?? sys.sockets.authenticated) : null;

  return (
    <div className="min-h-full" style={{ background: '#F3F5F9' }}>
      <style>{CSS}</style>

      {/* ── Hero: central de controle ─────────────────────────────── */}
      <div className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0B2366 55%, #123A9C 100%)` }}>
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.15))',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.15))',
        }} />
        <div className="absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full pointer-events-none"
             style={{ background: `radial-gradient(circle, ${statusUi.glow}, transparent 65%)`, transition: 'background .6s' }} />

        <div className="relative px-6 lg:px-9 pt-8 pb-7">
          <div className="flex flex-wrap items-start gap-5">
            <div className="flex items-center gap-5 min-w-0">
              <div className="relative w-[68px] h-[68px] flex-shrink-0 grid place-items-center">
                <span className="absolute inset-0 rounded-full" style={{ background: statusUi.color, animation: 'monPing 2.4s cubic-bezier(0,0,.2,1) infinite' }} />
                <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #ffffff55, ${statusUi.color} 60%)`, boxShadow: `0 0 36px ${statusUi.glow}` }} />
                <statusUi.Icon size={30} className="relative text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold uppercase" style={{ color: CYAN, letterSpacing: '0.18em' }}>Central de monitoramento</p>
                <h1 className="font-tight text-[34px] leading-tight font-extrabold text-white" style={{ letterSpacing: '-0.02em' }}>{statusUi.text}</h1>
                <p className="text-[15px] mt-0.5" style={{ color: 'rgba(226,232,240,0.75)' }}>{statusUi.sub}</p>
              </div>
            </div>

            <div className="ml-auto flex flex-col items-end gap-3">
              <div className="flex items-center gap-2">
                <button onClick={() => setPaused(p => !p)}
                        className="flex items-center gap-2 text-[15px] font-semibold px-4 py-2.5 rounded-xl text-white transition-colors hover:bg-white/15"
                        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)' }}>
                  {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Retomar' : 'Pausar'}
                </button>
                <button onClick={() => void load()}
                        className="flex items-center gap-2 text-[15px] font-semibold px-4 py-2.5 rounded-xl transition-transform hover:-translate-y-px"
                        style={{ background: '#fff', color: NAVY, boxShadow: '0 6px 18px -6px rgba(0,0,0,0.4)' }}>
                  <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Atualizar
                </button>
              </div>
              <div className="flex items-center gap-2 text-[14px]" style={{ color: 'rgba(226,232,240,0.7)' }}>
                <span className="w-2 h-2 rounded-full" style={{ background: paused ? AMBER : GREEN, animation: paused ? undefined : 'monBreath 1.6s ease-in-out infinite' }} />
                <span className="font-mono-jet">{updatedSec == null ? 'carregando…' : `atualizado há ${updatedSec}s`}</span>
                <span>·</span>
                <span>{paused ? 'pausado' : `a cada ${POLL_MS / 1000}s`}</span>
              </div>
            </div>
          </div>

          {/* Indicadores */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mt-7">
            <HeroKpi i={0} icon={<Clock size={17} />} accent={CYAN} label="API no ar" value={sys ? dur(sys.uptimeSec) : '—'}
                     hint={sys ? `desde ${new Date(sys.startedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''} />
            <HeroKpi i={1} icon={<Cpu size={17} />} accent="#A78BFA" label="Memória da API" value={bytes(sys?.memory.rss)} meter={memPct}
                     hint={sys ? `atraso ${Math.round(sys.eventLoopLagMs.p99)} ms · carga ${sys.host.loadavg[0].toFixed(2)}` : ''}
                     warn={!!sys && sys.eventLoopLagMs.p99 > 200} />
            <HeroKpi i={2} icon={<Database size={17} />} accent="#60A5FA" label="Banco de dados" value={sys ? `${sys.db.latencyMs} ms` : '—'}
                     hint={sys ? `${bytes(sys.db.sizeBytes)} · ${sys.db.connections ?? '—'} conexões` : ''}
                     warn={!!sys && sys.db.latencyMs > 300} />
            <HeroKpi i={3} icon={<HardDrive size={17} />} accent="#34D399" label="Disco" value={diskPct == null ? '—' : `${diskPct}%`} meter={diskPct}
                     hint={sys?.disk ? `${bytes(sys.disk.freeBytes)} livres` : ''} warn={diskPct != null && diskPct > 90} />
            <HeroKpi i={4} icon={<Users size={17} />} accent="#FBBF24" label="Pessoas conectadas" value={people == null ? '—' : String(people)}
                     hint={sys ? `${sys.sockets.total} tela(s) aberta(s) · ${sys.sockets.guests} sem login` : ''} />
            <HeroKpi i={5} icon={<ShieldAlert size={17} />} accent="#F87171" label="Segurança (24 h)" value={data ? String(secTotal) : '—'}
                     hint={data ? `${total(r => r.level === 'error' || r.level === 'critical')} erro(s) ou crítico(s)` : ''}
                     warn={!!total(r => r.level === 'critical')} />
          </div>
        </div>
      </div>

      <div className="px-6 lg:px-9 py-7 flex flex-col gap-6">
        {error && <p className="text-[16px] px-4 py-3 rounded-xl" style={{ background: '#FEF2F2', color: RED_D }}>{error}</p>}

        {/* Alertas */}
        {!!data?.alerts.length && (
          <div className="grid lg:grid-cols-2 gap-3">
            {data.alerts.map((a, i) => {
              const crit = a.level === 'critical';
              return (
                <div key={i} className="mon-rise flex items-center gap-3 pl-4 pr-5 py-3.5 rounded-2xl bg-white relative overflow-hidden"
                     style={{ boxShadow: SHADOW, animationDelay: `${i * 60}ms` }}>
                  <span className="absolute left-0 top-0 bottom-0 w-1.5" style={{ background: crit ? RED : AMBER }} />
                  <span className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0 ml-1.5"
                        style={{ background: crit ? '#FEE2E2' : '#FEF3C7', color: crit ? RED_D : AMBER_D }}>
                    {crit ? <AlertOctagon size={20} /> : <AlertTriangle size={20} />}
                  </span>
                  <span className="text-[16px] font-medium" style={{ color: INK }}>{a.message}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Sessões ao vivo */}
        <Section title="Sessões ao vivo" icon={<Radio size={18} />} tint={RED} count={data?.live.length}>
          {!data ? <Skeleton /> : data.live.length === 0 ? (
            <Empty icon={<Gavel size={26} />} text="Nenhuma sessão em andamento agora." sub="Quando uma câmara abrir sessão, ela aparece aqui em tempo real." />
          ) : (
            <div className={`grid gap-4 ${data.live.length > 1 ? 'lg:grid-cols-2' : ''}`}>
              {data.live.map((s, i) => <LiveCard key={s.id} s={s} now={now} i={i} />)}
            </div>
          )}
        </Section>

        {/* Tablets */}
        <Section title="Tablets" icon={<Tablet size={18} />} tint={BLUE} count={data?.tablets.length}
                 action={data && (
                   <div className="flex flex-wrap gap-2">
                     <Pill color={GREEN_D} bg="#ECFDF5" dot={GREEN} label={`${tabletCount.online} online`} />
                     {!!tabletCount.sem_sinal && <Pill color={RED_D} bg="#FEF2F2" dot={RED} label={`${tabletCount.sem_sinal} sem sinal`} />}
                     {!!tabletCount.saiu && <Pill color={MUTED} bg="#F1F5F9" dot={SOFT} label={`${tabletCount.saiu} desconectado(s)`} />}
                     {!!tabletCount.offline && <Pill color={MUTED} bg="#F8FAFC" dot="#CBD5E1" label={`${tabletCount.offline} offline`} />}
                     {!!tabletCount.lowBat && <Pill color={RED_D} bg="#FEF2F2" dot={RED} label={`${tabletCount.lowBat} bateria baixa`} />}
                   </div>
                 )}>
          {!data ? <Skeleton /> : data.tablets.length === 0 ? <Empty icon={<MonitorSmartphone size={26} />} text="Nenhum tablet aprovado." /> : (
            <div className="flex flex-col gap-6">
              {tabletsByChamber.map(([chamber, list]) => (
                <div key={chamber}>
                  <p className="text-[13px] font-bold uppercase mb-3 flex items-center gap-2" style={{ color: MUTED, letterSpacing: '0.12em' }}>
                    {chamber}<span className="flex-1 h-px" style={{ background: LINE }} />
                  </p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
                    {list.map((t, i) => <TabletCard key={t.id} t={t} now={now} i={i} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="grid xl:grid-cols-3 gap-6 items-start">
          {/* Eventos */}
          <div className="xl:col-span-2">
            <Section title="Eventos" icon={<Activity size={18} />} tint="#8B5CF6" flush
                     action={
                       <div className="flex rounded-xl p-1" style={{ background: '#EEF2F7' }}>
                         {GROUP_TABS.map(([g, l]) => (
                           <button key={g} onClick={() => setGroup(g)}
                                   className="px-3 py-1.5 rounded-lg text-[15px] font-semibold transition-all"
                                   style={group === g ? { background: '#fff', color: INK, boxShadow: '0 1px 3px rgba(15,23,42,0.12)' } : { color: MUTED }}>{l}</button>
                         ))}
                       </div>
                     }>
              {!data ? <Skeleton rows={6} /> : data.events.length === 0 ? <Empty icon={<CheckCircle2 size={26} />} text="Nenhum evento registrado." tone={GREEN} /> : (
                <div className="max-h-[620px] overflow-y-auto mon-scroll">
                  {data.events.map((e, i) => {
                    const ls = LEVEL_STYLE[e.level] ?? LEVEL_STYLE.info;
                    const Ico = KIND_ICON[e.kind] ?? Info;
                    return (
                      <div key={e.id} className="group flex items-start gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50/80"
                           style={{ borderTop: i ? `1px solid ${LINE}` : undefined }}>
                        <span className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0" style={{ background: ls.bg, color: ls.color }}>
                          <Ico size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[16px] font-bold" style={{ color: INK }}>{KIND[e.kind] ?? e.kind}</span>
                            <span className="text-[12px] font-bold uppercase px-2 py-0.5 rounded-md" style={{ color: ls.color, background: ls.bg, letterSpacing: '0.06em' }}>{ls.label}</span>
                          </div>
                          <p className="text-[15px] leading-snug mt-0.5" style={{ color: '#334155' }}>{e.message}</p>
                          <p className="text-[14px] mt-1 flex flex-wrap gap-x-3" style={{ color: SOFT }}>
                            {e.chamberName && <span>{e.chamberName}</span>}
                            {e.userName && <span>{e.userName}</span>}
                            {e.ip && <span className="font-mono-jet">IP {e.ip}</span>}
                          </p>
                        </div>
                        <span className="text-[14px] flex-shrink-0 font-mono-jet pt-1" style={{ color: MUTED }} title={new Date(e.at).toLocaleString('pt-BR')}>
                          {ago(e.at, now)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>
          </div>

          <div className="flex flex-col gap-6">
            {/* Segurança 24h */}
            <Section title="Segurança · 24 h" icon={<ShieldAlert size={18} />} tint={RED}>
              {!data ? <Skeleton rows={3} /> : sec24.length === 0 ? (
                <Empty icon={<ShieldCheck size={26} />} text="Nenhuma tentativa suspeita." tone={GREEN} />
              ) : (
                <div className="flex flex-col gap-3">
                  {sec24.map(([k, n]) => {
                    const hot = ['token_reutilizado', 'integridade'].includes(k);
                    return (
                      <div key={k}>
                        <div className="flex items-baseline gap-2 text-[15px]">
                          <span style={{ color: INK }}>{KIND[k] ?? k}</span>
                          <span className="ml-auto font-tight font-extrabold text-[17px]" style={{ color: hot ? RED_D : INK }}>{n}</span>
                        </div>
                        <div className="h-2 rounded-full mt-1.5 overflow-hidden" style={{ background: '#F1F5F9' }}>
                          <div className="h-full rounded-full" style={{
                            width: `${Math.max(4, (n / sec24[0][1]) * 100)}%`,
                            background: hot ? `linear-gradient(90deg, ${RED}, ${RED_D})` : `linear-gradient(90deg, #FDBA74, ${AMBER})`,
                            transition: 'width .6s',
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {!!data?.topIps.length && (
                <div className="mt-5 pt-4" style={{ borderTop: `1px dashed ${LINE}` }}>
                  <p className="text-[13px] font-bold uppercase mb-2" style={{ color: SOFT, letterSpacing: '0.12em' }}>Origens mais ativas</p>
                  <div className="flex flex-col gap-1.5">
                    {data.topIps.map(r => (
                      <div key={r.ip} className="flex items-center gap-2.5 rounded-xl px-3 py-2" style={{ background: '#F8FAFC' }}>
                        <code className="font-mono-jet text-[14px] font-semibold" style={{ color: INK }}>{r.ip}</code>
                        <span className="text-[13px] truncate" style={{ color: SOFT }}>{r.kinds.map(k => KIND[k] ?? k).join(', ')}</span>
                        <span className="ml-auto text-[14px] font-bold px-2 py-0.5 rounded-md tabular-nums"
                              style={r.n >= 20 ? { background: '#FEE2E2', color: RED_D } : { background: '#E2E8F0', color: INK }}>{r.n}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Section>

            {/* Linha do tempo */}
            <Section title="Atividade das câmaras · 24 h" icon={<Clock size={18} />} tint={GREEN_D}>
              {!data ? <Skeleton rows={4} /> : data.timeline.length === 0 ? <Empty icon={<Clock size={26} />} text="Sem atividade nas últimas 24 h." /> : (
                <div className="max-h-[420px] overflow-y-auto mon-scroll -mr-2 pr-2">
                  <div className="relative pl-6">
                    <span className="absolute left-[7px] top-2 bottom-2 w-px" style={{ background: '#E2E8F0' }} />
                    {data.timeline.map(t => {
                      const c = ACTION_COLOR(t.action);
                      return (
                        <div key={t.id} className="relative pb-4 last:pb-0">
                          <span className="absolute -left-6 top-1 w-[15px] h-[15px] rounded-full grid place-items-center" style={{ background: `${c}22` }}>
                            <span className="w-[7px] h-[7px] rounded-full" style={{ background: c }} />
                          </span>
                          <div className="flex items-baseline gap-2">
                            <p className="text-[15px] font-semibold" style={{ color: INK }}>
                              {ACTION[t.action] ?? t.action}{t.detail?.number ? ` · ${t.detail.number}` : ''}
                            </p>
                            <span className="ml-auto text-[13px] font-mono-jet flex-shrink-0" style={{ color: SOFT }}>{hhmm(t.at)}</span>
                          </div>
                          <p className="text-[14px] truncate" style={{ color: MUTED }}>{[t.chamberName, t.userName].filter(Boolean).join(' · ')}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Componentes ──────────────────────────────────────────────────────────

function HeroKpi({ i, icon, accent, label, value, hint, meter, warn }: {
  i: number; icon: React.ReactNode; accent: string; label: string; value: string; hint?: string; meter?: number | null; warn?: boolean;
}) {
  const bar = warn ? AMBER : accent;
  return (
    <div className="mon-rise relative rounded-2xl p-4 overflow-hidden backdrop-blur-sm"
         style={{
           animationDelay: `${i * 70}ms`,
           background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))',
           border: `1px solid ${warn ? 'rgba(245,158,11,0.55)' : 'rgba(255,255,255,0.12)'}`,
         }}>
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: `${accent}26`, color: accent }}>{icon}</span>
        <span className="text-[14px] font-semibold truncate" style={{ color: 'rgba(226,232,240,0.85)' }}>{label}</span>
      </div>
      <p className="font-tight text-[30px] font-extrabold mt-3 leading-none text-white tabular-nums" style={{ letterSpacing: '-0.02em' }}>{value}</p>
      {meter != null && (
        <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ background: 'rgba(255,255,255,0.12)' }}>
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(3, meter))}%`, background: bar, boxShadow: `0 0 10px ${bar}`, transition: 'width .6s' }} />
        </div>
      )}
      {hint && <p className="text-[13px] mt-2 truncate" style={{ color: 'rgba(203,213,225,0.7)' }}>{hint}</p>}
    </div>
  );
}

function LiveCard({ s, now, i }: { s: LiveS; now: number; i: number }) {
  const pct = s.members ? Math.round((s.present / s.members) * 100) : 0;
  const elapsed = s.startedAt ? now - new Date(s.startedAt).getTime() : 0;
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="mon-rise rounded-2xl overflow-hidden bg-white" style={{ boxShadow: SHADOW, border: `1px solid ${LINE}`, animationDelay: `${i * 80}ms` }}>
      <div className="relative flex items-center gap-3 px-5 py-3 overflow-hidden" style={{ background: 'linear-gradient(90deg, #7F1D1D, #B91C1C 60%, #DC2626)' }}>
        <span className="absolute inset-y-0 w-1/3 pointer-events-none" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)', animation: 'monSweep 3.2s linear infinite' }} />
        <span className="relative flex w-2.5 h-2.5">
          <span className="absolute inset-0 rounded-full bg-white" style={{ animation: 'monPing 1.6s cubic-bezier(0,0,.2,1) infinite' }} />
          <span className="relative w-2.5 h-2.5 rounded-full bg-white" />
        </span>
        <span className="relative text-[13px] font-extrabold uppercase text-white" style={{ letterSpacing: '0.2em' }}>Ao vivo</span>
        <span className="relative ml-auto font-mono-jet text-[18px] font-bold text-white tabular-nums">{s.startedAt ? clock(elapsed) : '—'}</span>
      </div>

      <div className="p-5 flex gap-5 items-center">
        <div className="relative w-[100px] h-[100px] flex-shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" stroke="#EEF2F7" strokeWidth="8" />
            <circle cx="50" cy="50" r={r} fill="none" stroke={pct >= 50 ? GREEN : AMBER} strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset .7s' }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-tight text-[20px] font-extrabold leading-none" style={{ color: INK }}>{s.present}/{s.members}</p>
              <p className="text-[11px] font-semibold mt-0.5" style={{ color: MUTED }}>presentes</p>
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-tight text-[20px] font-extrabold truncate" style={{ color: INK }}>{s.chamberName}</p>
          <p className="text-[15px]" style={{ color: MUTED }}>{s.number}ª Sessão {TYPE_LABEL[s.type] ?? s.type}</p>
          <div className="flex flex-wrap gap-2 mt-2.5">
            <Pill color="#1E40AF" bg="#EFF6FF" label={phaseLabel(s.phase)} />
            <Pill color={GREEN_D} bg="#ECFDF5" icon={<Users size={14} />} label={`${s.connected} pessoa(s) conectada(s)`} />
            {!!s.connectedGuests && <Pill color={MUTED} bg="#F1F5F9" icon={<MonitorSmartphone size={14} />} label={`${s.connectedGuests} telão/público`} />}
          </div>
        </div>
      </div>

      {s.voting && (
        <div className="mx-5 mb-5 rounded-xl px-4 py-3" style={{ background: 'linear-gradient(90deg, #EFF6FF, #E0E7FF)' }}>
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 text-white" style={{ background: BLUE }}><Vote size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase" style={{ color: BLUE, letterSpacing: '0.12em' }}>Votação em andamento · {s.voting.number}</p>
              <p className="text-[15px] font-semibold truncate" style={{ color: '#1E3A8A' }}>{s.voting.title}</p>
            </div>
            <span className="font-tight text-[22px] font-extrabold flex-shrink-0" style={{ color: '#1E3A8A' }}>
              {s.voting.votes}<span className="text-[14px] font-semibold" style={{ color: '#3B5BAE' }}>/{s.present}</span>
            </span>
          </div>
          <div className="h-1.5 rounded-full mt-2.5 overflow-hidden" style={{ background: 'rgba(20,71,230,0.15)' }}>
            <div className="h-full rounded-full" style={{ width: `${s.present ? Math.min(100, (s.voting.votes / s.present) * 100) : 0}%`, background: BLUE, transition: 'width .6s' }} />
          </div>
        </div>
      )}
    </div>
  );
}

function TabletCard({ t, now, i }: { t: TabletRow; now: number; i: number }) {
  const s = tabletState(t);
  const lowBat = t.batteryLevel != null && t.batteryLevel <= 20 && !t.charging;
  const batColor = lowBat ? RED : t.batteryLevel != null && t.batteryLevel <= 50 ? AMBER : GREEN;
  const dim = !t.online;
  return (
    <div className="mon-rise relative rounded-2xl bg-white p-4 pl-5 overflow-hidden transition-shadow hover:shadow-md"
         style={{ border: `1px solid ${LINE}`, boxShadow: SHADOW, animationDelay: `${Math.min(i, 12) * 40}ms` }}>
      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: s.color }} />
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold truncate" style={{ color: INK }}>{t.label || t.name || 'Tablet'}</p>
          <p className="text-[13px] font-mono-jet" style={{ color: SOFT }}>{t.code}</p>
        </div>
        <span className="flex items-center gap-1.5 text-[13px] font-bold px-2 py-1 rounded-lg flex-shrink-0" style={{ background: s.bg, color: s.dark }}>
          {s.key === 'online'
            ? <span className="relative flex w-2 h-2"><span className="absolute inset-0 rounded-full" style={{ background: GREEN, animation: 'monPing 2s cubic-bezier(0,0,.2,1) infinite' }} /><span className="relative w-2 h-2 rounded-full" style={{ background: GREEN }} /></span>
            : <s.Icon size={13} />}
          {s.label}
        </span>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <span className="w-7 h-7 rounded-full grid place-items-center text-[12px] font-bold flex-shrink-0"
              style={{ background: dim ? '#F1F5F9' : '#E0E7FF', color: dim ? SOFT : '#3730A3' }}>
          {(t.userName ?? '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold truncate" style={{ color: dim ? MUTED : INK }}>{t.userName ?? 'Sem vereador'}</p>
          <p className="text-[13px]" style={{ color: SOFT }}>
            {t.loggedOut ? 'saiu da conta ' : ''}{ago((t.loggedOut && t.loggedOutAt) || t.lastHeartbeatAt || t.lastSeenAt, now)}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="font-semibold flex items-center gap-1" style={{ color: MUTED }}>
            {t.charging ? <BatteryCharging size={14} style={{ color: GREEN }} /> : null} Bateria
          </span>
          <span className="ml-auto font-tight font-extrabold text-[15px]" style={{ color: t.batteryLevel == null ? SOFT : lowBat ? RED_D : INK }}>
            {t.batteryLevel == null ? '—' : `${t.batteryLevel}%`}
          </span>
        </div>
        <div className="h-2 rounded-full mt-1 overflow-hidden" style={{ background: '#F1F5F9' }}>
          {t.batteryLevel != null && (
            <div className="h-full rounded-full" style={{ width: `${Math.max(3, t.batteryLevel)}%`, background: batColor, opacity: dim ? 0.45 : 1, transition: 'width .6s' }} />
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3 text-[13px]">
        <span className="font-mono-jet px-1.5 py-0.5 rounded-md" style={{ background: '#F1F5F9', color: INK }} title={t.otaUpdateId ?? ''}>
          {t.appVersion ? `v${t.appVersion}` : 'sem app'}
        </span>
        {t.lastScreen && <span className="font-mono-jet truncate" style={{ color: SOFT }}>{t.lastScreen}</span>}
      </div>
    </div>
  );
}

function Section({ title, icon, tint, count, action, flush, children }: {
  title: string; icon?: React.ReactNode; tint: string; count?: number; action?: React.ReactNode; flush?: boolean; children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-3xl overflow-hidden" style={{ boxShadow: SHADOW, border: `1px solid ${LINE}` }}>
      <div className="flex flex-wrap items-center gap-3 px-6 pt-5 pb-4">
        {icon && <span className="w-10 h-10 rounded-xl grid place-items-center" style={{ background: `${tint}14`, color: tint }}>{icon}</span>}
        <h3 className="font-tight text-[20px] font-extrabold" style={{ color: INK, letterSpacing: '-0.01em' }}>{title}</h3>
        {count != null && <span className="text-[14px] font-bold px-2.5 py-0.5 rounded-full" style={{ background: '#F1F5F9', color: MUTED }}>{count}</span>}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div className={flush ? 'pb-2' : 'px-6 pb-6'} style={flush ? { borderTop: `1px solid ${LINE}` } : undefined}>{children}</div>
    </section>
  );
}

function Pill({ label, color, bg, dot, icon }: { label: string; color: string; bg: string; dot?: string; icon?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold px-2.5 py-1 rounded-full" style={{ background: bg, color }}>
      {dot && <span className="w-2 h-2 rounded-full" style={{ background: dot }} />}
      {icon}{label}
    </span>
  );
}

function Empty({ icon, text, sub, tone }: { icon: React.ReactNode; text: string; sub?: string; tone?: string }) {
  return (
    <div className="py-10 flex flex-col items-center gap-2 text-center">
      <span className="w-14 h-14 rounded-2xl grid place-items-center" style={{ background: tone ? '#ECFDF5' : '#F1F5F9', color: tone ?? SOFT }}>{icon}</span>
      <p className="text-[16px] font-semibold mt-1" style={{ color: INK }}>{text}</p>
      {sub && <p className="text-[14px]" style={{ color: MUTED }}>{sub}</p>}
    </div>
  );
}

function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="py-4 px-1 flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="h-4 rounded-full animate-pulse" style={{ background: '#EEF2F7', width: `${90 - i * 12}%` }} />)}
    </div>
  );
}
