import React, { useMemo, useState } from 'react';
import { buildAcceptanceCases } from '../engine/acceptanceRunner.ts';
import type { AnyFiscalDoc } from '../engine/types.ts';
import { ArrowUpRight, CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';

export function AcceptanceView({
  onLoadSampleDoc,
}: {
  onLoadSampleDoc: (doc: AnyFiscalDoc) => void;
}) {
  const [runStamp, setRunStamp] = useState(() => new Date().toLocaleTimeString('pt-BR'));

  const executed = useMemo(() => {
    void runStamp;
    return buildAcceptanceCases().map((def) => ({
      def,
      ...def.evaluate(),
    }));
  }, [runStamp]);

  const passedCount = executed.filter((e) => e.result.passed).length;
  const pct = Math.round((passedCount / Math.max(1, executed.length)) * 100);

  return (
    <div className="space-y-5">
      {/* Executive QA Scoreboard */}
      <section
        className="rounded-2xl p-5 sm:p-6 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(125deg, #061626 0%, #0B2540 58%, #065F46 100%)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div className="absolute inset-0 gm-hero-grid opacity-20 pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="w-4 h-4" /> Roteiro de Aceite · Página 13
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {passedCount} / {executed.length} aprovados ({pct}%)
            </h1>
            <p className="text-xs text-slate-300">
              Última execução: <span className="font-mono">{runStamp}</span> · Carregue qualquer cenário diretamente no editor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRunStamp(new Date().toLocaleTimeString('pt-BR'))}
            className="gm-btn-teal !px-5 !py-2.5"
          >
            <Play className="w-4 h-4" /> Executar todos
          </button>
        </div>
        <div className="relative mt-4 h-2 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: pct === 100 ? 'linear-gradient(90deg, #34D399 0%, #5EEAD4 100%)' : '#F59E0B',
            }}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {executed.map(({ result, sampleDoc }) => (
          <article key={result.caseNumber} className="gm-card gm-card-hover p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
                    <span className="font-mono px-1.5 py-0.5 rounded" style={{ background: 'var(--brand-mint)' }}>
                      #{result.caseNumber}
                    </span>
                    <span>{result.docKind.toUpperCase()}</span>
                  </div>
                  <h2 className="text-sm font-extrabold mt-1.5 wrap-anywhere leading-snug">{result.title}</h2>
                </div>
                {result.passed ? (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border"
                    style={{ background: 'var(--status-ok-bg)', borderColor: 'var(--status-ok-border)', color: 'var(--status-ok-text)' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Aprovado
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border"
                    style={{ background: 'var(--status-error-bg)', borderColor: 'var(--status-error-border)', color: 'var(--status-error-text)' }}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Falha
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {result.ruleRefs.map((r) => (
                  <span
                    key={r}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md border"
                    style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    {r}
                  </span>
                ))}
                <span
                  className="text-[10px] px-2 py-0.5 rounded-md font-mono"
                  style={{ background: 'var(--surface-readonly)', color: 'var(--text-muted)' }}
                >
                  {result.rulePackVersion}
                </span>
              </div>

              <div className="gm-surface-subtle p-3 text-xs space-y-1.5 leading-relaxed">
                <div><strong style={{ color: 'var(--text-primary)' }}>Perfil:</strong> <span style={{ color: 'var(--text-secondary)' }}>{result.perfilFiscal}</span></div>
                <div><strong style={{ color: 'var(--text-primary)' }}>Entrada:</strong> <span style={{ color: 'var(--text-secondary)' }}>{result.entrada}</span></div>
                <div className="wrap-anywhere"><strong style={{ color: 'var(--text-primary)' }}>Mensagem:</strong> <span style={{ color: 'var(--text-secondary)' }}>{result.mensagemApresentada}</span></div>
                <div className="wrap-anywhere"><strong style={{ color: 'var(--brand-teal-deep)' }}>Evidência:</strong> <span style={{ color: 'var(--text-primary)' }}>{result.evidencia}</span></div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => onLoadSampleDoc(sampleDoc)}
                className="gm-btn-secondary !py-1.5 !px-3.5 !text-xs"
              >
                Carregar no Editor <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
