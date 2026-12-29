import React, { useMemo, useState } from 'react';
import { CATALOG_ENTRIES, generateCatalogHtml } from '../engine/catalog.ts';
import { SCHEMA_COUNTS } from '../engine/tables.ts';
import { Download, Search } from 'lucide-react';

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Catálogo de Campos e Tags</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Contagem dos esquemas de entrada da especificação v1.0 (<strong>{SCHEMA_COUNTS.total.toLocaleString('pt-BR')}</strong> nós totais). Não representa campos obrigatórios de digitação.
          </p>
        </div>
        <button type="button" onClick={handleDownloadHtml} className="gm-btn-primary">
          <Download className="w-4 h-4" /> Baixar Catálogo HTML
        </button>
      </div>

      {/* Schema Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {(['ALL', 'CT-e', 'MDF-e', 'CIOT', 'DPS', 'NF-e'] as const).map((key) => {
          const active = docFilter === key;
          const count = key === 'ALL' ? SCHEMA_COUNTS.total : SCHEMA_COUNTS[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => setDocFilter(key)}
              className="gm-card p-3 text-left cursor-pointer transition-colors"
              style={active ? { borderColor: 'var(--brand-teal)', background: 'var(--brand-mint)' } : undefined}
            >
              <div className="text-[11px] font-bold" style={{ color: active ? 'var(--brand-teal-deep)' : 'var(--text-muted)' }}>
                {key === 'ALL' ? 'Todos' : key}
              </div>
              <div className="text-lg font-extrabold tabular-nums mt-0.5">{count.toLocaleString('pt-BR')}</div>
              <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>nós do esquema</div>
            </button>
          );
        })}
      </div>

      <div className="gm-card p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar tag, caminho XML/JSON ou regra (ex.: F113, G048, E0313, cTribMun, qCom)..."
            className="gm-input !pl-9"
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
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap">
                    <div className="font-bold">{entry.doc}</div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{entry.schemaRef}</div>
                  </td>
                  <td>
                    <code className="text-xs font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-subtle)' }}>
                      {entry.tag}
                    </code>
                    <div className="text-[11px] font-mono mt-1 break-all" style={{ color: 'var(--text-muted)' }}>
                      {entry.path}
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-xs">{entry.grupo}</td>
                  <td className="text-xs">
                    <div>{entry.tipo}</div>
                    <div className="opacity-70">{entry.ocorrencia} · {entry.obrigatoriedade}</div>
                  </td>
                  <td>
                    {entry.regra ? (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap" style={{ background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)' }}>
                        {entry.regra}
                      </span>
                    ) : (
                      <span className="text-xs opacity-50">—</span>
                    )}
                  </td>
                  <td className="text-xs max-w-[320px] wrap-anywhere">{entry.descricao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
