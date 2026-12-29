import React, { useMemo, useState } from 'react';
import { CATALOG_ENTRIES, generateCatalogHtml } from '../engine/catalog.ts';
import { SCHEMA_COUNTS } from '../engine/tables.ts';
import { Download, Search } from 'lucide-react';

const DOC_ACCENTS: Record<string, string> = {
  ALL: '#0D9488',
  'CT-e': '#4F46E5',
  'MDF-e': '#0D9488',
  CIOT: '#D97706',
  DPS: '#7C3AED',
  'NF-e': '#0284C7',
};

export function CatalogView() {
  const [docFilter, setDocFilter] = useState<'ALL' | 'CT-e' | 'MDF-e' | 'CIOT' | 'DPS' | 'NF-e'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG_ENTRIES.filter((e) => {
      if (docFilter !== 'ALL' && e.doc !== docFilter) return false;
      if (q) {
        const hay = `${e.tag} ${e.path} ${e.grupo} ${e.regra ?? ''} ${e.descricao}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [docFilter, query]);

  const handleDownloadHtml = () => {
    const html = generateCatalogHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalogo-fiscal-gerentemax-v1.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Catálogo de Campos e Tags</h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Contagem dos esquemas de entrada da especificação v1.0 (<strong>{SCHEMA_COUNTS.total.toLocaleString('pt-BR')}</strong> nós totais). Não representa campos obrigatórios de digitação.
          </p>
        </div>
        <button type="button" onClick={handleDownloadHtml} className="gm-btn-primary">
          <Download className="w-4 h-4" /> Baixar Catálogo HTML
        </button>
      </div>

      {/* Schema Breakdown with Proportional Bars */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {(['ALL', 'CT-e', 'MDF-e', 'CIOT', 'DPS', 'NF-e'] as const).map((key) => {
          const active = docFilter === key;
          const count = key === 'ALL' ? SCHEMA_COUNTS.total : SCHEMA_COUNTS[key];
          const pct = Math.max(4, Math.round((count / SCHEMA_COUNTS.total) * 100));
          const accent = DOC_ACCENTS[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => setDocFilter(key)}
              className="gm-card gm-card-hover p-3.5 text-left cursor-pointer space-y-2"
              style={active ? { borderColor: accent, boxShadow: `0 0 0 2px color-mix(in srgb, ${accent} 20%, transparent)` } : undefined}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold" style={{ color: active ? accent : 'var(--text-muted)' }}>
                  {key === 'ALL' ? 'Todos' : key}
                </span>
                <span className="text-[10px] font-mono opacity-65 tabular-nums">{pct}%</span>
              </div>
              <div className="text-xl font-extrabold tabular-nums tracking-tight">{count.toLocaleString('pt-BR')}</div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: accent }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="gm-card p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3" style={{ color: 'var(--text-muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar tag, caminho XML/JSON ou regra (ex.: F113, G048, E0313, cTribMun, qCom)..."
            className="gm-input !pl-10"
          />
        </div>
      </div>

      <div className="gm-card overflow-hidden">
        <div className="gm-table-wrap">
          <table className="gm-table">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Tag / Caminho</th>
                <th>Grupo</th>
                <th>Tipo / Ocorr.</th>
                <th>Regra</th>
                <th>Descrição</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => {
                const accent = DOC_ACCENTS[entry.doc] ?? '#0D9488';
                return (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap">
                      <span
                        className="text-xs font-extrabold px-2 py-0.5 rounded-md border inline-block"
                        style={{
                          background: `color-mix(in srgb, ${accent} 12%, transparent)`,
                          color: accent,
                          borderColor: `color-mix(in srgb, ${accent} 28%, transparent)`,
                        }}
                      >
                        {entry.doc}
                      </span>
                      <div className="text-[10px] font-mono mt-1" style={{ color: 'var(--text-muted)' }}>
                        {entry.schemaRef}
                      </div>
                    </td>
                    <td>
                      <code
                        className="text-xs font-semibold px-2 py-0.5 rounded-md border inline-block"
                        style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border-subtle)' }}
                      >
                        {entry.tag}
                      </code>
                      <div className="text-[11px] font-mono mt-1 break-all" style={{ color: 'var(--text-muted)' }}>
                        {entry.path}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs font-medium">{entry.grupo}</td>
                    <td className="text-xs">
                      <div className="font-mono text-[11px]">{entry.tipo}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {entry.ocorrencia} · {entry.obrigatoriedade}
                      </div>
                    </td>
                    <td>
                      {entry.regra ? (
                        <span
                          className="px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap border"
                          style={{ background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)', borderColor: 'var(--brand-mint-border)' }}
                        >
                          {entry.regra}
                        </span>
                      ) : (
                        <span className="text-xs opacity-40">—</span>
                      )}
                    </td>
                    <td className="text-xs max-w-[320px] wrap-anywhere leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {entry.descricao}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
