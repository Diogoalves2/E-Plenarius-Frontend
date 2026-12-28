'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Download, Search, ChevronRight, Vote, FileSpreadsheet, CheckCircle2, XCircle, ListChecks, Lock, FileText, Braces } from 'lucide-react';
import { PublicShell, publicGet, PUBLIC_API, PUBLIC_MEDIA, STATUS_PUB, ROLE_PUB, T, dataPub } from '@/components/public/PublicShell';
import { Select } from '@/components/ui/Select';
import {
  useTip, Legend, ChartCard, DataTable, StackedBar, MonthlyColumns, fillMonths, monthLabel, Avatar, Ring,
} from '@/components/public/charts';

interface Votacao {
  id: string; number: string; type: string; title: string; authorName: string; votingType: string; majority: string;
  status: string; votesYes: number; votesNo: number; votesAbstain: number; votingClosedAt: string;
  sessionNumber: number; sessionDate: string;
}
interface Membro {
  id: string; name: string; party: string | null; role: string; title: string | null; avatarUrl: string | null; initials: string | null;
  taxaPresenca: number | null; presencas: number; sessoes: number;
  votos: { sim: number; nao: number; abstencao: number; naoVotou: number; elegiveis: number };
  alinhamento: number | null; autorias: { total: number; aprovadas: number };
}
interface Estatisticas {
  totais: { votacoes: number; aprovadas: number; rejeitadas: number; nominais: number; secretas: number; sessoes: number };
  porMes: { mes: string; aprovadas: number; rejeitadas: number }[];
  porTipo: { tipo: string; aprovadas: number; rejeitadas: number }[];
  membros: Membro[];
}

const MAJ: Record<string, string> = { simples: 'Maioria simples', absoluta: 'Maioria absoluta', dois_tercos: 'Dois terços' };
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '—');

const VOTE_LEGEND = [
  { label: 'Sim', color: T.sim }, { label: 'Abstenção', color: T.abst },
  { label: 'Não', color: T.nao }, { label: 'Não votou', color: T.ausente },
];
const RESULT_LEGEND = [{ label: 'Aprovadas', color: T.sim }, { label: 'Rejeitadas', color: T.nao }];

export default function VotacoesPublicoPage() {
  const { chamberId } = useParams<{ chamberId: string }>();
  const [list, setList] = useState<Votacao[]>([]);
  const [est, setEst] = useState<Estatisticas | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [result, setResult] = useState('');
  const [tipo, setTipo] = useState('');
  const tip = useTip();

  useEffect(() => {
    Promise.all([
      publicGet<Votacao[]>(`/public/chambers/${chamberId}/votacoes?limit=200`),
      publicGet<Estatisticas>(`/public/chambers/${chamberId}/estatisticas`),
    ]).then(([l, e]) => { setList(l ?? []); setEst(e); setLoading(false); });
  }, [chamberId]);

  const tipos = useMemo(() => [...new Set(list.map(v => v.type).filter(Boolean))].sort(), [list]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return list.filter(v =>
      (!t || `${v.number} ${v.title} ${v.authorName} ${v.type}`.toLowerCase().includes(t))
      && (!result || v.status === result) && (!tipo || v.type === tipo));
  }, [list, q, result, tipo]);

  const meses = useMemo(() => fillMonths(est?.porMes ?? []), [est]);
  const voteBar = (m: Membro) => (
    <StackedBar title={m.name} tip={tip} height={14} focusable={false} segs={[
      { key: 's', label: 'sim', value: m.votos.sim, color: T.sim },
      { key: 'a', label: 'abstenção', value: m.votos.abstencao, color: T.abst },
      { key: 'n', label: 'não', value: m.votos.nao, color: T.nao },
      { key: 'x', label: 'não votou', value: m.votos.naoVotou, color: T.ausente },
    ]} />
  );
  const tot = est?.totais;
  const nada = !loading && (!tot || tot.votacoes === 0);

  return (
    <PublicShell chamberId={chamberId} active="votacoes" title="Votações"
                 subtitle="Resultados das matérias votadas em plenário e como cada vereador votou.">
      {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin" size={24} color={T.muted} /></div> : (
        <div ref={tip.box} className="relative flex flex-col gap-5">
          {tip.node}

          {nada ? (
            <div className="bg-white rounded-2xl py-16 px-6 text-center" style={{ border: `1px solid ${T.hair}` }}>
              <Vote size={36} className="mx-auto mb-3" color="#CBD5E1" />
              <p className="font-semibold">Ainda não há votações concluídas</p>
              <p className="text-sm mt-1" style={{ color: T.muted }}>Os resultados aparecem aqui assim que cada votação é encerrada em plenário.</p>
            </div>
          ) : tot && est && (
            <>
              <section className="relative overflow-hidden rounded-3xl p-5 sm:p-7 text-white"
                       style={{ background: 'linear-gradient(135deg, #0B1E4A 0%, #13307A 55%, #1D4ED8 100%)', boxShadow: '0 10px 30px rgba(11,30,74,0.18)' }}>
                <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} aria-hidden />
                <div className="absolute right-20 -bottom-28 w-56 h-56 rounded-full" style={{ background: 'rgba(255,255,255,0.04)' }} aria-hidden />
                <div className="relative flex flex-col md:flex-row md:items-center gap-6">
                  <div className="flex items-center gap-5">
                    <Ring value={tot.votacoes ? (tot.aprovadas / tot.votacoes) * 100 : 0} size={116} stroke={11}
                          color="#34D399" track="rgba(255,255,255,0.14)">
                      <span className="font-extrabold" style={{ fontSize: 28, letterSpacing: '-0.03em' }}>{pct(tot.aprovadas, tot.votacoes)}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.7)' }}>aprovação</span>
                    </Ring>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'rgba(255,255,255,0.65)' }}>Resumo do plenário</p>
                      <p className="font-extrabold mt-1" style={{ fontSize: 'clamp(26px, 4vw, 38px)', lineHeight: 1.05, letterSpacing: '-0.03em' }}>
                        {tot.votacoes} {tot.votacoes === 1 ? 'votação concluída' : 'votações concluídas'}
                      </p>
                      <p className="text-sm mt-1.5" style={{ color: 'rgba(255,255,255,0.75)' }}>em {tot.sessoes} {tot.sessoes === 1 ? 'sessão' : 'sessões'} · resultados com verificação pública</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 md:ml-auto md:w-[420px]">
                    {[
                      { label: 'Aprovadas', value: tot.aprovadas, icon: <CheckCircle2 size={16} />, color: '#34D399' },
                      { label: 'Rejeitadas', value: tot.rejeitadas, icon: <XCircle size={16} />, color: '#F87171' },
                      { label: 'Nominais', value: tot.nominais, icon: <ListChecks size={16} />, color: '#A5B4FC',
                        hint: tot.secretas ? `${tot.secretas} secreta(s)` : 'voto aberto' },
                    ].map(k => (
                      <div key={k.label} className="rounded-2xl px-3.5 py-3" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: k.color }}>{k.icon}{k.label}</span>
                        <p className="font-extrabold mt-1" style={{ fontSize: 28, lineHeight: 1, letterSpacing: '-0.03em' }}>{k.value}</p>
                        {k.hint && <p className="text-[11px] mt-1" style={{ color: 'rgba(255,255,255,0.6)' }}>{k.hint}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <div className="grid lg:grid-cols-5 gap-5">
                <ChartCard className="lg:col-span-3" title="Votações por mês" subtitle="Últimos 12 meses, pela data de encerramento"
                           legend={<Legend items={RESULT_LEGEND} />}
                           table={<DataTable head={['Mês', 'Aprovadas', 'Rejeitadas', 'Total']}
                                             rows={meses.filter(m => m.aprovadas + m.rejeitadas).map(m => [monthLabel(m.mes), m.aprovadas, m.rejeitadas, m.aprovadas + m.rejeitadas])} />}>
                  <MonthlyColumns data={meses} tip={tip} />
                </ChartCard>

                <ChartCard className="lg:col-span-2" title="Resultado por tipo de matéria" subtitle="Total de matérias votadas de cada tipo"
                           legend={<Legend items={RESULT_LEGEND} />}
                           table={<DataTable head={['Tipo', 'Aprovadas', 'Rejeitadas']} rows={est.porTipo.map(t => [t.tipo, t.aprovadas, t.rejeitadas])} />}>
                  <div className="flex flex-col gap-3.5">
                    {est.porTipo.slice(0, 7).map(t => {
                      const total = t.aprovadas + t.rejeitadas;
                      const max = Math.max(...est.porTipo.map(x => x.aprovadas + x.rejeitadas));
                      return (
                        <div key={t.tipo}>
                          <div className="flex items-baseline justify-between text-sm mb-1.5">
                            <span className="truncate pr-2" style={{ color: T.ink }}>{t.tipo}</span>
                            <span className="text-xs flex-shrink-0" style={{ color: T.muted }}>{total}</span>
                          </div>
                          <div style={{ width: `${Math.max((total / max) * 100, 6)}%` }}>
                            <StackedBar title={t.tipo} tip={tip} height={10} segs={[
                              { key: 'a', label: 'aprovadas', value: t.aprovadas, color: T.sim },
                              { key: 'r', label: 'rejeitadas', value: t.rejeitadas, color: T.nao },
                            ]} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ChartCard>
              </div>

              <ChartCard title="Como cada vereador votou"
                         subtitle="Votações abertas (nominais). Em votação secreta o voto individual não é registrado. O presidente vota só nos casos previstos no regimento."
                         legend={<Legend items={VOTE_LEGEND} />}
                         table={<DataTable head={['Vereador', 'Sim', 'Não', 'Abstenção', 'Não votou', 'Acompanhou o resultado', 'Presença']}
                                           rows={est.membros.map(m => [m.name, m.votos.sim, m.votos.nao, m.votos.abstencao, m.votos.naoVotou,
                                             m.alinhamento == null ? '—' : `${m.alinhamento}%`, m.taxaPresenca == null ? '—' : `${m.taxaPresenca}%`])} />}>
                <div className="flex flex-col divide-y" style={{ borderColor: T.grid }}>
                  {est.membros.map(m => (
                    <Link key={m.id} href={`/publico/${chamberId}/vereadores/${m.id}`}
                          className="block py-3 hover:bg-slate-50 rounded-lg px-1 -mx-1">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-none sm:w-56">
                          <Avatar src={m.avatarUrl ? `${PUBLIC_MEDIA}${m.avatarUrl}` : null} initials={m.initials} size={42} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate" style={{ color: T.ink }}>{m.name}</p>
                            <p className="text-xs truncate" style={{ color: T.muted }}>{[m.party, ROLE_PUB(m)].filter(Boolean).join(' · ')}</p>
                          </div>
                        </div>
                        <div className="hidden sm:block flex-1 min-w-0">{voteBar(m)}</div>
                        <div className="text-right flex-shrink-0" style={{ minWidth: 104 }}>
                          <span className="inline-block text-sm font-bold px-2.5 py-0.5 rounded-full" style={{ background: '#EEF2FF', color: '#3730A3' }}>
                            {m.alinhamento == null ? '—' : `${m.alinhamento}%`}
                          </span>
                          <p className="text-[11px] mt-1" style={{ color: T.muted }}>acompanhou o resultado</p>
                        </div>
                      </div>
                      <div className="sm:hidden mt-2.5">{voteBar(m)}</div>
                    </Link>
                  ))}
                </div>
              </ChartCard>
            </>
          )}

          <section className="bg-white rounded-3xl p-4 sm:p-6" style={{ border: `1px solid ${T.hair}`, boxShadow: '0 1px 2px rgba(15,23,42,0.04)' }}>
            <div className="flex flex-wrap items-end gap-3 mb-5">
              <div className="mr-auto">
                <h3 className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>Todas as votações</h3>
                <p className="text-xs mt-0.5" style={{ color: T.muted }}>{filtered.length} de {list.length} · toque em uma votação para ver o voto de cada vereador</p>
              </div>
              <div className="flex items-center gap-2 rounded-xl px-3 flex-1 sm:flex-none sm:w-72" style={{ border: `1px solid ${T.hair}`, background: '#F8FAFC' }}>
                <Search size={15} color={T.muted} />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Número, ementa ou autor"
                       className="flex-1 py-2.5 text-sm outline-none bg-transparent min-w-0" aria-label="Buscar votação" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <div className="flex rounded-full p-1" style={{ background: '#F1F5F9' }} role="radiogroup" aria-label="Resultado">
                {([['', 'Todas', list.length], ['aprovado', 'Aprovadas', list.filter(v => v.status === 'aprovado').length],
                   ['rejeitado', 'Rejeitadas', list.filter(v => v.status === 'rejeitado').length]] as const).map(([val, label, n]) => {
                  const on = result === val;
                  return (
                    <button key={label} type="button" role="radio" aria-checked={on} onClick={() => setResult(val)}
                            className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors"
                            style={on ? { background: '#fff', color: T.ink, boxShadow: '0 1px 3px rgba(15,23,42,0.12)' } : { color: T.muted }}>
                      {label} <span style={{ color: on ? T.accent : '#94A3B8' }}>{n}</span>
                    </button>
                  );
                })}
              </div>
              {tipos.length > 1 && (
                <div className="w-[210px]">
                  <Select size="sm" ariaLabel="Tipo de matéria" value={tipo} onChange={setTipo}
                          options={[{ value: '', label: 'Todos os tipos' }, ...tipos.map(t => ({ value: t, label: t }))]} />
                </div>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="py-12 text-center">
                <Search size={28} className="mx-auto mb-2" color="#CBD5E1" />
                <p className="text-sm" style={{ color: T.muted }}>Nenhuma votação encontrada com esses filtros.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filtered.map(v => {
                  const st = STATUS_PUB[v.status];
                  const ok = v.status === 'aprovado';
                  const total = (v.votesYes ?? 0) + (v.votesNo ?? 0) + (v.votesAbstain ?? 0);
                  const d = v.votingClosedAt ? new Date(v.votingClosedAt) : null;
                  return (
                    <Link key={v.id} href={`/publico/${chamberId}/votacoes/${v.id}`}
                          className="group relative flex gap-4 rounded-2xl p-4 sm:p-5 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
                          style={{ border: `1px solid ${T.hair}` }}>
                      <span className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full" style={{ background: ok ? T.sim : T.nao }} aria-hidden />
                      <div className="hidden sm:flex flex-col items-center justify-center rounded-xl flex-shrink-0 w-[64px] h-[68px]"
                           style={{ background: '#F1F5F9' }}>
                        <span className="font-extrabold leading-none" style={{ fontSize: 24, color: T.ink }}>{d ? d.toLocaleDateString('pt-BR', { day: '2-digit' }) : '—'}</span>
                        <span className="text-[11px] font-bold uppercase mt-1" style={{ color: T.muted }}>{d ? d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') : ''}</span>
                        <span className="text-[10px]" style={{ color: '#94A3B8' }}>{d ? d.getFullYear() : ''}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="text-[13px] font-extrabold" style={{ color: T.accent }}>{v.number}</span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F1F5F9', color: T.ink2 }}>{v.type}</span>
                          {v.votingType === 'secreta' && (
                            <span className="flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F5F3FF', color: '#6D28D9' }}>
                              <Lock size={10} /> Secreta
                            </span>
                          )}
                          {st && (
                            <span className="ml-auto flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full" style={{ color: st.color, background: st.bg }}>
                              {ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {st.label}
                            </span>
                          )}
                        </div>
                        <p className="text-[15px] font-semibold leading-snug" style={{ color: T.ink }}>{v.title}</p>
                        <p className="text-xs mt-1.5" style={{ color: T.muted }}>
                          {[v.authorName && `Autoria: ${v.authorName}`, `${v.sessionNumber}ª sessão`, MAJ[v.majority], d && `encerrada em ${dataPub(v.votingClosedAt)}`].filter(Boolean).join(' · ')}
                        </p>
                        {total > 0 && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
                            <div className="flex-1 min-w-[160px]">
                              <StackedBar title={v.number} tip={tip} height={8} focusable={false} segs={[
                                { key: 's', label: 'sim', value: v.votesYes ?? 0, color: T.sim },
                                { key: 'a', label: 'abstenção', value: v.votesAbstain ?? 0, color: T.abst },
                                { key: 'n', label: 'não', value: v.votesNo ?? 0, color: T.nao },
                              ]} />
                            </div>
                            <div className="flex items-center gap-1.5 text-xs" style={{ fontVariantNumeric: 'tabular-nums' }}>
                              {[['Sim', v.votesYes ?? 0, T.sim], ['Não', v.votesNo ?? 0, T.nao], ['Abst.', v.votesAbstain ?? 0, T.abst]].map(([l, n, c]) => (
                                <span key={l as string} className="flex items-center gap-1 px-2 py-0.5 rounded-md" style={{ background: '#F8FAFC', border: `1px solid ${T.hair}`, color: T.ink2 }}>
                                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: c as string }} /><b style={{ color: T.ink }}>{n}</b> {l}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <ChevronRight size={18} color="#CBD5E1" className="hidden sm:block self-center flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section id="dados-abertos" className="bg-white rounded-3xl p-4 sm:p-6 scroll-mt-4" style={{ border: `1px solid ${T.hair}` }}>
            <div className="flex items-center gap-2">
              <FileSpreadsheet size={18} color={T.accent} />
              <h3 className="text-[15px] font-semibold">Dados abertos</h3>
            </div>
            <p className="text-sm mt-1 mb-4" style={{ color: T.muted }}>
              Planilhas CSV (separador “;”, UTF-8) atualizadas automaticamente. Uso livre, citando a fonte — Lei 12.527/2011.
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              {[
                ['votacoes.csv', 'Votações e resultados', 'Uma linha por matéria votada'],
                ['votos-nominais.csv', 'Votos nominais', 'Voto de cada vereador'],
                ['presencas.csv', 'Presença por vereador', 'Sessões e comparecimento'],
              ].map(([f, label, hint]) => (
                <a key={f} href={`${PUBLIC_API}/public/chambers/${chamberId}/dados/${f}`}
                   className="group flex items-center gap-3 px-4 py-3.5 rounded-2xl hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
                   style={{ border: `1px solid ${T.hair}`, color: T.ink }}>
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl flex-shrink-0" style={{ background: '#EEF2FF', color: T.accent }}><FileText size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs" style={{ color: T.muted }}>{hint} · CSV</span>
                  </span>
                  <Download size={16} color={T.accent} className="group-hover:translate-y-0.5 transition-transform" />
                </a>
              ))}
            </div>
            <p className="flex items-center gap-1.5 text-xs mt-4 break-all" style={{ color: T.muted }}>
              <Braces size={13} /> API (JSON): <code>{PUBLIC_API}/public/chambers/{chamberId}/votacoes</code>
            </p>
          </section>
        </div>
      )}
    </PublicShell>
  );
}
