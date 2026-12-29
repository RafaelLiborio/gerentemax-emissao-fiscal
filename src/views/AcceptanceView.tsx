import React, { useMemo, useState } from 'react';
import { buildAcceptanceCases } from '../engine/acceptanceRunner.ts';
import type { AnyFiscalDoc } from '../engine/types.ts';
import { CheckCircle2, Play, XCircle } from 'lucide-react';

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Casos de Aceite do Protótipo (14 Cenários)</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Roteiro executável da página 13 da especificação. Use "Carregar no Editor" para inspecionar cada regra ao vivo.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold border"
            style={{
              background: passedCount === 14 ? 'var(--status-ok-bg)' : 'var(--status-error-bg)',
              borderColor: passedCount === 14 ? 'var(--status-ok-border)' : 'var(--status-error-border)',
              color: passedCount === 14 ? 'var(--status-ok-text)' : 'var(--status-error-text)',
            }}
          >
            {passedCount} / 14 aprovados · {runStamp}
          </span>
          <button type="button" onClick={() => setRunStamp(new Date().toLocaleTimeString('pt-BR'))} className="gm-btn-teal">
            <Play className="w-4 h-4" /> Executar todos
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {executed.map(({ result, sampleDoc }) => (
          <article key={result.caseNumber} className="gm-card p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
                    Cenário {result.caseNumber} · {result.docKind.toUpperCase()}
                  </div>
                  <h2 className="text-sm font-bold mt-0.5 wrap-anywhere">{result.title}</h2>
                </div>
                {result.passed ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0" style={{ background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)' }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0" style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-text)' }}>
                    <XCircle className="w-3.5 h-3.5" /> Falha
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {result.ruleRefs.map((r) => (
                  <span key={r} className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-subtle)', color: 'var(--text-secondary)' }}>
                    {r}
                  </span>
                ))}
                <span className="text-[10px] px-1.5 py-0.5 rounded font-mono" style={{ background: 'var(--surface-readonly)', color: 'var(--text-muted)' }}>
                  {result.rulePackVersion}
                </span>
              </div>

              <div className="gm-surface-subtle p-2.5 text-xs space-y-1">
                <div><strong>Perfil:</strong> {result.perfilFiscal}</div>
                <div><strong>Entrada:</strong> {result.entrada}</div>
                <div className="wrap-anywhere"><strong>Mensagem:</strong> {result.mensagemApresentada}</div>
                <div className="wrap-anywhere"><strong>Evidência:</strong> {result.evidencia}</div>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => onLoadSampleDoc(sampleDoc)} className="gm-btn-secondary !py-1.5 !px-3 !text-xs">
                Carregar no Editor
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
