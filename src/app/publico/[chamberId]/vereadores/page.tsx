'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Users, Search, ChevronRight } from 'lucide-react';
import { PublicShell, publicGet, PUBLIC_MEDIA, ROLE_PUB, T } from '@/components/public/PublicShell';
import { Legend, Ring, StackedBar, useTip } from '@/components/public/charts';

interface Membro {
  id: string; name: string; party: string | null; role: string; title: string | null; avatarUrl: string | null; initials: string | null;
  sessoes: number; presencas: number; taxaPresenca: number | null;
  votos: { sim: number; nao: number; abstencao: number; naoVotou: number; elegiveis: number };
  alinhamento: number | null; autorias: { total: number; aprovadas: number };
}

/** Mesma regra do backend (common/legislative.ts → mesaRank). */
function mesaRank(m: { role: string; title: string | null }): number {
  if (m.role === 'presidente') return 0;
  const t = (m.title ?? '').trim();
  if (m.role === 'vice_presidente' || /^vice[\s-]*presidente/i.test(t)) return 1;
  if (/^1\s*[º°o.]?\s*secret/i.test(t)) return 2;
  if (/^2\s*[º°o.]?\s*secret/i.test(t)) return 3;
  return 4;
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Retrato em destaque no topo do card (foto inteira, enquadrada pelo rosto). */
function Retrato({ src, initials }: { src: string | null; initials: string | null }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden" style={{ background: '#E8ECF2' }}>
      {src && !broken
        /* eslint-disable-next-line @next/next/no-img-element */
        ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)}
               className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" style={{ objectPosition: 'center 22%' }} />
        : <div className="w-full h-full flex items-center justify-center font-extrabold" style={{ color: '#94A3B8', fontSize: 44 }}>{initials}</div>}
    </div>
  );
}

const presColor = (v: number | null) => v == null ? '#CBD5E1' : v >= 85 ? T.sim : v >= 65 ? '#D97706' : T.nao;

export default function VereadoresPublicoPage() {
  const { chamberId } = useParams<{ chamberId: string }>();
  const [membros, setMembros] = useState<Membro[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const tip = useTip();

  useEffect(() => {
    publicGet<{ membros: Membro[] }>(`/public/chambers/${chamberId}/estatisticas`).then(d => { setMembros(d?.membros ?? null); setLoading(false); });
  }, [chamberId]);

  const { mesa, demais, mediaPres } = useMemo(() => {
    const all = membros ?? [];
    const f = q.trim() ? all.filter(m => norm(`${m.name} ${m.party ?? ''} ${ROLE_PUB(m)}`).includes(norm(q.trim()))) : all;
    const pres = all.map(m => m.taxaPresenca).filter((v): v is number => v != null);
    return {
      mesa: f.filter(m => mesaRank(m) < 4),
      demais: f.filter(m => mesaRank(m) >= 4),
      mediaPres: pres.length ? Math.round(pres.reduce((a, b) => a + b, 0) / pres.length) : null,
    };
  }, [membros, q]);

  const partidos = useMemo(() => new Set((membros ?? []).map(m => m.party).filter(Boolean)).size, [membros]);

  const card = (m: Membro, destaque: boolean) => {
    const votou = m.votos.sim + m.votos.nao + m.votos.abstencao;
    const role = ROLE_PUB(m);
    return (
      <Link key={m.id} href={`/publico/${chamberId}/vereadores/${m.id}`}
            className="group bg-white rounded-2xl p-3 flex flex-col transition-shadow duration-200 hover:shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
            style={{ border: `1px solid ${T.hair}` }}>
        <div className="relative">
          <Retrato src={m.avatarUrl ? `${PUBLIC_MEDIA}${m.avatarUrl}` : null} initials={m.initials} />
          <span className="absolute left-2.5 top-2.5 text-[11px] font-bold px-2.5 py-1 rounded-full"
                style={destaque ? { background: T.ink, color: '#fff' } : { background: '#fff', color: T.ink2 }}>{role}</span>
        </div>

        <div className="px-1.5 pt-3.5 flex flex-col gap-3.5 flex-1">
          <div>
            <p className="text-[16px] font-bold leading-snug line-clamp-2 min-h-[44px]" style={{ color: T.ink, letterSpacing: '-0.01em' }}>{m.name}</p>
            {m.party && <p className="text-xs font-semibold mt-0.5" style={{ color: T.muted }}>{m.party}</p>}
          </div>

          <div className="flex items-center gap-3">
            <Ring value={m.taxaPresenca} size={48} stroke={5} color={presColor(m.taxaPresenca)}>
              <span className="text-[12px] font-extrabold leading-none" style={{ color: T.ink }}>{m.taxaPresenca == null ? '—' : `${m.taxaPresenca}%`}</span>
            </Ring>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold" style={{ color: T.ink }}>Presença</p>
              <p className="text-xs" style={{ color: T.muted }}>{m.presencas} de {m.sessoes} sessões</p>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs mb-1.5">
              <span className="font-semibold" style={{ color: T.ink2 }}>Votações nominais</span>
              <span style={{ color: T.muted }}><b style={{ color: T.ink }}>{votou}</b>/{m.votos.elegiveis}</span>
            </div>
            <StackedBar title={m.name} tip={tip} height={6} focusable={false} segs={[
              { key: 's', label: 'sim', value: m.votos.sim, color: T.sim },
              { key: 'a', label: 'abstenção', value: m.votos.abstencao, color: T.abst },
              { key: 'n', label: 'não', value: m.votos.nao, color: T.nao },
              { key: 'x', label: 'não votou', value: m.votos.naoVotou, color: T.ausente },
            ]} />
            <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: T.muted, fontVariantNumeric: 'tabular-nums' }}>
              {([['Sim', m.votos.sim, T.sim], ['Não', m.votos.nao, T.nao], ['Abst.', m.votos.abstencao, T.abst]] as const).map(([l, n, c]) => (
                <span key={l} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ background: c }} /><b style={{ color: T.ink }}>{n}</b> {l}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-auto">
            <div className="rounded-xl px-3 py-2.5" style={{ background: '#F4F6F9' }}>
              <p className="text-[15px] font-bold leading-none" style={{ color: T.ink }}>{m.alinhamento == null ? '—' : `${m.alinhamento}%`}</p>
              <p className="text-[11px] mt-1 leading-tight" style={{ color: T.muted }}>acompanhou o resultado</p>
            </div>
            <div className="rounded-xl px-3 py-2.5" style={{ background: '#F4F6F9' }}>
              <p className="text-[15px] font-bold leading-none" style={{ color: T.ink }}>{m.autorias.total}</p>
              <p className="text-[11px] mt-1 leading-tight" style={{ color: T.muted }}>autoria · {m.autorias.aprovadas} aprov.</p>
            </div>
          </div>

          <span className="flex items-center justify-center gap-1 text-[13px] font-semibold py-1" style={{ color: T.accent }}>
            Ver perfil <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>
    );
  };

  const secao = (titulo: string, desc: string, list: Membro[], destaque: boolean) => list.length > 0 && (
    <section>
      <div className="flex items-end gap-3 mb-4">
        <div>
          <h3 className="text-lg font-bold" style={{ color: T.ink, letterSpacing: '-0.02em' }}>{titulo}</h3>
          <p className="text-xs mt-0.5" style={{ color: T.muted }}>{desc}</p>
        </div>
        <span className="ml-auto text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: '#F1F5F9', color: T.ink2 }}>{list.length}</span>
      </div>
      <div className={`grid sm:grid-cols-2 lg:grid-cols-3 ${destaque ? 'xl:grid-cols-4' : ''} gap-4`}>{list.map(m => card(m, destaque))}</div>
    </section>
  );

  return (
    <PublicShell chamberId={chamberId} active="vereadores" title="Vereadores"
                 subtitle="Composição da Casa, presença nas sessões e participação nas votações nominais.">
      {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin" size={24} color={T.muted} /></div>
        : !membros?.length ? (
          <div className="bg-white rounded-2xl py-16 text-center" style={{ border: `1px solid ${T.hair}` }}>
            <Users size={36} className="mx-auto mb-3" color="#CBD5E1" />
            <p className="font-semibold">Nenhum vereador cadastrado</p>
          </div>
        ) : (
        <div ref={tip.box} className="relative flex flex-col gap-8">
          {tip.node}

          <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-white rounded-2xl p-4 sm:p-5" style={{ border: `1px solid ${T.hair}` }}>
            <div className="flex items-center gap-6 sm:gap-8">
              {[
                { v: membros.length, l: 'vereadores' },
                { v: partidos, l: partidos === 1 ? 'partido' : 'partidos' },
                { v: mediaPres == null ? '—' : `${mediaPres}%`, l: 'presença média' },
              ].map(k => (
                <div key={k.l}>
                  <p className="font-extrabold leading-none" style={{ fontSize: 28, color: T.ink, letterSpacing: '-0.03em' }}>{k.v}</p>
                  <p className="text-xs mt-1" style={{ color: T.muted }}>{k.l}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:ml-auto">
              <Legend items={[{ label: 'Sim', color: T.sim }, { label: 'Abstenção', color: T.abst }, { label: 'Não', color: T.nao }, { label: 'Não votou', color: T.ausente }]} />
              <div className="flex items-center gap-2 rounded-xl px-3 sm:w-64" style={{ border: `1px solid ${T.hair}`, background: '#F8FAFC' }}>
                <Search size={15} color={T.muted} />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Nome, partido ou cargo"
                       className="flex-1 py-2.5 text-sm outline-none bg-transparent min-w-0" aria-label="Buscar vereador" />
              </div>
            </div>
          </div>

          {secao('Mesa Diretora', 'Presidência e secretaria da Casa', mesa, true)}
          {secao(mesa.length ? 'Demais vereadores' : 'Vereadores', 'Em ordem alfabética', demais, false)}
          {!mesa.length && !demais.length && (
            <div className="py-12 text-center">
              <Search size={28} className="mx-auto mb-2" color="#CBD5E1" />
              <p className="text-sm" style={{ color: T.muted }}>Nenhum vereador encontrado para “{q}”.</p>
            </div>
          )}
        </div>
      )}
    </PublicShell>
  );
}
