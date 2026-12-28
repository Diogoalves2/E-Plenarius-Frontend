'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ArrowLeft, ChevronRight, CalendarCheck2, Vote, Target, FileText, CheckCircle2, XCircle, MinusCircle } from 'lucide-react';
import { PublicShell, publicGet, PUBLIC_MEDIA, STATUS_PUB, CHOICE_PUB, ROLE_PUB, T, dataPub } from '@/components/public/PublicShell';
import { DataTable, Portrait, Ring, StackedBar, useTip } from '@/components/public/charts';

interface Perfil {
  id: string; name: string; party: string | null; role: string; title: string | null; avatarUrl: string | null; initials: string | null;
  sessoes: number; presencas: number; taxaPresenca: number | null;
  votos: { id: string; number: string; title: string; status: string; choice: string; votingClosedAt: string; sessionNumber: number }[];
  autorias: { id: string; number: string; type: string; title: string; status: string }[];
}
interface Resumo {
  votos: { sim: number; nao: number; abstencao: number; naoVotou: number; elegiveis: number };
  alinhamento: number | null; autorias: { total: number; aprovadas: number };
}

const CHOICE_ICON: Record<string, React.ReactNode> = {
  sim: <CheckCircle2 size={14} />, nao: <XCircle size={14} />, abstencao: <MinusCircle size={14} />,
};
const CHOICE_BG: Record<string, string> = { sim: '#ECFDF5', nao: '#FEF2F2', abstencao: '#F1F5F9' };
const presColor = (v: number | null) => v == null ? '#CBD5E1' : v >= 85 ? T.sim : v >= 65 ? '#D97706' : T.nao;

function isMesa(p: { role: string; title: string | null }) {
  const t = (p.title ?? '').trim();
  return p.role === 'presidente' || p.role === 'vice_presidente' || /^vice[\s-]*presidente/i.test(t) || /^[12]\s*[º°o.]?\s*secret/i.test(t);
}

type Filtro = '' | 'sim' | 'nao' | 'abstencao';

export default function PerfilVereadorPage() {
  const { chamberId, userId } = useParams<{ chamberId: string; userId: string }>();
  const [p, setP] = useState<Perfil | null>(null);
  const [r, setR] = useState<Resumo | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('');
  const [showTable, setShowTable] = useState(false);
  const tip = useTip();

  useEffect(() => {
    Promise.all([
      publicGet<Perfil>(`/public/chambers/${chamberId}/vereadores/${userId}`),
      publicGet<{ membros: (Resumo & { id: string })[] }>(`/public/chambers/${chamberId}/estatisticas`),
    ]).then(([perfil, est]) => {
      setP(perfil);
      setR(est?.membros.find(m => m.id === userId) ?? null);
      setLoading(false);
    });
  }, [chamberId, userId]);

  const v = r?.votos;
  const votou = v ? v.sim + v.nao + v.abstencao : 0;
  const votosFiltrados = useMemo(() => (p?.votos ?? []).filter(x => !filtro || x.choice === filtro), [p, filtro]);

  const kpis = p && [
    { icon: <Vote size={17} />, color: '#0891B2', bg: '#ECFEFF', label: 'Votou nas nominais', value: v ? `${votou}/${v.elegiveis}` : '—', hint: 'votações abertas' },
    { icon: <Target size={17} />, color: '#7C3AED', bg: '#F5F3FF', label: 'Acompanhou o resultado', value: r?.alinhamento == null ? '—' : `${r.alinhamento}%`, hint: 'dos votos sim/não' },
    { icon: <FileText size={17} />, color: T.sim, bg: '#ECFDF5', label: 'Matérias de autoria', value: String(r?.autorias.total ?? p.autorias.length), hint: `${r?.autorias.aprovadas ?? 0} aprovada(s)` },
  ];

  return (
    <PublicShell chamberId={chamberId} active="vereadores" title="Perfil do vereador"
                 subtitle="Presença, votos nominais e matérias de autoria.">
      <Link href={`/publico/${chamberId}/vereadores`}
            className="inline-flex items-center gap-1.5 text-sm mb-5 font-semibold px-3 py-1.5 rounded-full bg-white hover:bg-slate-50"
            style={{ color: T.accent, border: `1px solid ${T.hair}` }}>
        <ArrowLeft size={14} /> Todos os vereadores
      </Link>
      {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin" size={24} color={T.muted} /></div>
        : !p ? <p className="text-sm" style={{ color: T.muted }}>Vereador não encontrado.</p> : (
        <div ref={tip.box} className="relative flex flex-col gap-5">
          {tip.node}

          {/* ── Cabeçalho do perfil: retrato de borda a borda + dados ── */}
          <section className="bg-white rounded-2xl overflow-hidden flex flex-col md:flex-row" style={{ border: `1px solid ${T.hair}` }}>
            <Portrait src={p.avatarUrl ? `${PUBLIC_MEDIA}${p.avatarUrl}` : null} initials={p.initials} zoom={false}
                      className="w-full aspect-[4/3] md:aspect-auto md:w-[300px] md:min-h-[320px] flex-shrink-0" />
            <div className="flex-1 min-w-0 p-5 sm:p-7 flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                      style={isMesa(p) ? { background: T.ink, color: '#fff' } : { background: '#F1F5F9', color: T.ink2 }}>{ROLE_PUB(p)}</span>
                {isMesa(p) && <span className="text-[11px] font-semibold" style={{ color: T.muted }}>Mesa Diretora</span>}
              </div>
              <h2 className="font-extrabold mt-3" style={{ color: T.ink, fontSize: 'clamp(24px, 3.2vw, 34px)', lineHeight: 1.1, letterSpacing: '-0.03em' }}>{p.name}</h2>
              {p.party && <p className="text-sm font-semibold mt-1.5" style={{ color: T.muted }}>{p.party}</p>}

              <div className="flex items-center gap-4 mt-6 p-4 rounded-2xl" style={{ background: '#F4F6F9' }}>
                <Ring value={p.taxaPresenca} size={76} stroke={8} color={presColor(p.taxaPresenca)}>
                  <span className="text-lg font-extrabold leading-none" style={{ color: T.ink }}>{p.taxaPresenca == null ? '—' : `${p.taxaPresenca}%`}</span>
                </Ring>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: T.ink }}><CalendarCheck2 size={15} color={T.accent} /> Presença nas sessões</p>
                  <p className="text-sm mt-0.5" style={{ color: T.muted }}>Compareceu a <b style={{ color: T.ink }}>{p.presencas}</b> de {p.sessoes} sessões realizadas</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                {kpis!.map(k => (
                  <div key={k.label} className="rounded-2xl p-4 flex items-start gap-3" style={{ border: `1px solid ${T.hair}` }}>
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0" style={{ background: k.bg, color: k.color }}>{k.icon}</span>
                    <div className="min-w-0">
                      <p className="text-xl font-extrabold leading-none" style={{ color: T.ink, letterSpacing: '-0.02em' }}>{k.value}</p>
                      <p className="text-xs font-semibold mt-1.5" style={{ color: T.ink2 }}>{k.label}</p>
                      <p className="text-[11px]" style={{ color: T.muted }}>{k.hint}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="grid lg:grid-cols-3 gap-5 items-start">
            {/* ── Votos nominais ── */}
            <section className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6" style={{ border: `1px solid ${T.hair}` }}>
              <div className="flex flex-wrap items-end gap-3 mb-4">
                <div className="mr-auto">
                  <h3 className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>Votos nominais</h3>
                  <p className="text-xs mt-0.5" style={{ color: T.muted }}>Somente votações abertas. Em votação secreta o voto individual não é registrado.</p>
                </div>
                {p.votos.length > 0 && (
                  <div className="flex rounded-full p-1" style={{ background: '#F1F5F9' }} role="radiogroup" aria-label="Filtrar por voto">
                    {([['', 'Todos'], ['sim', 'Sim'], ['nao', 'Não'], ['abstencao', 'Abst.']] as const).map(([val, label]) => {
                      const on = filtro === val;
                      const n = val ? p.votos.filter(x => x.choice === val).length : p.votos.length;
                      return (
                        <button key={label} type="button" role="radio" aria-checked={on} onClick={() => setFiltro(val)}
                                className="px-3 py-1.5 rounded-full text-[13px] font-semibold"
                                style={on ? { background: '#fff', color: T.ink, boxShadow: '0 1px 2px rgba(15,23,42,0.08)' } : { color: T.muted }}>
                          {label} <span style={{ color: on ? T.accent : '#94A3B8' }}>{n}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {p.votos.length === 0 ? (
                <div className="py-10 text-center">
                  <Vote size={28} className="mx-auto mb-2" color="#CBD5E1" />
                  <p className="text-sm" style={{ color: T.muted }}>Nenhum voto nominal registrado.</p>
                </div>
              ) : votosFiltrados.length === 0 ? (
                <p className="py-10 text-center text-sm" style={{ color: T.muted }}>Nenhum voto com esse filtro.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {votosFiltrados.map(x => {
                    const ch = CHOICE_PUB[x.choice];
                    const st = STATUS_PUB[x.status];
                    return (
                      <Link key={x.id} href={`/publico/${chamberId}/votacoes/${x.id}`}
                            className="group flex items-center gap-3 sm:gap-4 rounded-xl p-3.5 hover:border-slate-300 transition-colors"
                            style={{ border: `1px solid ${T.hair}` }}>
                        <span className="flex items-center gap-1.5 text-[13px] font-bold px-3 py-1.5 rounded-lg flex-shrink-0 w-[104px] justify-center"
                              style={{ background: CHOICE_BG[x.choice] ?? '#F1F5F9', color: ch?.color ?? T.ink2 }}>
                          {CHOICE_ICON[x.choice]} {ch?.label ?? x.choice}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold leading-snug line-clamp-2" style={{ color: T.ink }}>
                            <span style={{ color: T.accent }}>{x.number}</span> — {x.title}
                          </p>
                          <p className="text-xs mt-1" style={{ color: T.muted }}>
                            {[`${x.sessionNumber}ª sessão`, x.votingClosedAt && dataPub(x.votingClosedAt)].filter(Boolean).join(' · ')}
                            {st && <> · matéria <b style={{ color: st.color }}>{st.label.toLowerCase()}</b></>}
                          </p>
                        </div>
                        <ChevronRight size={16} color="#CBD5E1" className="flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="flex flex-col gap-5">
              {/* ── Distribuição ── */}
              {v && (
                <section className="bg-white rounded-2xl p-4 sm:p-6" style={{ border: `1px solid ${T.hair}` }}>
                  <div className="flex items-start gap-2 mb-4">
                    <div className="mr-auto">
                      <h3 className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>Distribuição dos votos</h3>
                      <p className="text-xs mt-0.5" style={{ color: T.muted }}>{v.elegiveis} votações abertas</p>
                    </div>
                    <button type="button" onClick={() => setShowTable(s => !s)} className="text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-slate-50"
                            style={{ border: `1px solid ${T.hair}`, color: T.ink2 }}>{showTable ? 'Gráfico' : 'Tabela'}</button>
                  </div>
                  {showTable ? (
                    <DataTable head={['Voto', 'Quantidade']} rows={[['Sim', v.sim], ['Não', v.nao], ['Abstenção', v.abstencao], ['Não votou', v.naoVotou]]} />
                  ) : (
                    <>
                      <StackedBar title="Votos" tip={tip} height={14} segs={[
                        { key: 's', label: 'sim', value: v.sim, color: T.sim },
                        { key: 'a', label: 'abstenção', value: v.abstencao, color: T.abst },
                        { key: 'n', label: 'não', value: v.nao, color: T.nao },
                        { key: 'x', label: 'não votou', value: v.naoVotou, color: T.ausente },
                      ]} />
                      <div className="grid grid-cols-2 gap-2 mt-4" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {([['Sim', v.sim, T.sim], ['Não', v.nao, T.nao], ['Abstenção', v.abstencao, T.abst], ['Não votou', v.naoVotou, '#CBD5E1']] as const).map(([l, n, c]) => (
                          <div key={l} className="rounded-xl px-3 py-2.5" style={{ background: '#F4F6F9' }}>
                            <span className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: T.muted }}>
                              <span className="w-2 h-2 rounded-full" style={{ background: c }} />{l}
                            </span>
                            <p className="text-xl font-extrabold mt-0.5" style={{ color: T.ink }}>{n}</p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              )}

              {/* ── Autorias ── */}
              <section className="bg-white rounded-2xl p-4 sm:p-6" style={{ border: `1px solid ${T.hair}` }}>
                <div className="flex items-end gap-2 mb-4">
                  <h3 className="text-lg font-bold mr-auto" style={{ letterSpacing: '-0.02em' }}>Matérias de autoria</h3>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: '#F1F5F9', color: T.ink2 }}>{p.autorias.length}</span>
                </div>
                {p.autorias.length === 0 ? (
                  <div className="py-8 text-center">
                    <FileText size={26} className="mx-auto mb-2" color="#CBD5E1" />
                    <p className="text-sm" style={{ color: T.muted }}>Nenhuma matéria registrada.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {p.autorias.map(a => {
                      const st = STATUS_PUB[a.status];
                      return (
                        <div key={a.id} className="rounded-xl p-3.5" style={{ border: `1px solid ${T.hair}` }}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[13px] font-extrabold" style={{ color: T.accent }}>{a.number}</span>
                            <span className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full"
                                  style={st ? { color: st.color, background: st.bg } : { color: T.ink2, background: '#F1F5F9' }}>
                              {st ? st.label : 'Em tramitação'}
                            </span>
                          </div>
                          <p className="text-sm font-semibold leading-snug line-clamp-2" style={{ color: T.ink }}>{a.title}</p>
                          <p className="text-[11px] mt-1" style={{ color: T.muted }}>{a.type}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </PublicShell>
  );
}
