import React from 'react';
import { Check } from '@phosphor-icons/react';
import type { CustomField, FieldAnswerValue } from '../types/schema';

interface DynamicFieldRendererProps {
  field: CustomField;
  value: FieldAnswerValue | undefined;
  onChange: (next: FieldAnswerValue) => void;
  showError?: boolean;
}

export const DynamicFieldRenderer: React.FC<DynamicFieldRendererProps> = ({
  field,
  value,
  onChange,
  showError = false,
}) => {
  const errStyle = showError
    ? { borderColor: 'var(--sr-red-ink)', boxShadow: '0 0 0 1px var(--sr-red-ink)' }
    : undefined;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--sr-ink)] tracking-[-0.01em]">
        {field.label}
        {field.required && <span className="ml-1 text-[var(--ja-accent)]">*</span>}
      </label>
      {field.helpText && (
        <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed max-w-[68ch]">
          {field.helpText}
        </p>
      )}

      {field.type === 'short_text' && (
        <input
          type="text"
          className="sr-input"
          style={errStyle}
          placeholder={field.placeholder || 'Escriba su respuesta...'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'long_text' && (
        <textarea
          rows={3}
          className="sr-input resize-y"
          style={errStyle}
          placeholder={field.placeholder || 'Desarrolle su respuesta...'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'number' && (
        <input
          type="number"
          className="sr-input tabular-nums"
          style={errStyle}
          placeholder={field.placeholder || '0'}
          value={typeof value === 'number' || typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      )}

      {field.type === 'date' && (
        <input
          type="date"
          className="sr-input tabular-nums"
          style={errStyle}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'dropdown' && (
        <select
          className="sr-input"
          style={errStyle}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Seleccione una opción...</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.type === 'single_select' && (
        <div className="grid grid-cols-1 gap-2 pt-0.5">
          {(field.options || []).map((opt, idx) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`flex items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2.5 text-left text-sm transition ${
                  selected
                    ? 'border-[var(--sr-ink)] bg-[var(--sr-btn-sec-bg-hover)] text-[var(--sr-ink)] font-medium'
                    : 'border-[var(--sr-border)] bg-[var(--sr-bg-input)] text-[var(--sr-ink-secondary)] hover:border-[var(--sr-border-strong)] hover:text-[var(--sr-ink)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-[5px] text-[11px] font-mono-code font-semibold border transition ${
                      selected
                        ? 'bg-[var(--sr-btn-bg)] text-[var(--sr-btn-ink)] border-[var(--sr-btn-bg)]'
                        : 'bg-transparent text-[var(--sr-ink-muted)] border-[var(--sr-border)]'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </span>
                {selected && <Check size={15} weight="bold" className="text-[var(--ja-accent)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'multi_select' && (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {(field.options || []).map((opt) => {
            const arr = Array.isArray(value) ? value : [];
            const selected = arr.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const next = selected ? arr.filter((x) => x !== opt) : [...arr, opt];
                  onChange(next);
                }}
                className={`sr-chip ${selected ? 'sr-chip-selected' : ''}`}
              >
                {selected && <Check size={13} weight="bold" />}
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'yes_no' && (
        <div className="flex gap-2 pt-0.5">
          {[
            { label: 'Sí', val: true },
            { label: 'No', val: false },
          ].map((item) => {
            const selected = value === item.val;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onChange(item.val)}
                className={`sr-chip min-w-[96px] justify-center py-2 ${selected ? 'sr-chip-selected' : ''}`}
              >
                {selected && <Check size={14} weight="bold" />}
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'scale' && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {[1, 2, 3, 4, 5].map((n) => {
            const selected = value === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                className={`sr-chip h-10 w-11 justify-center tabular-nums font-semibold ${
                  selected ? 'sr-chip-selected' : ''
                }`}
              >
                {n}
              </button>
            );
          })}
          <span className="ml-2 text-xs text-[var(--sr-ink-muted)]">1 (mín.) · 5 (máx.)</span>
        </div>
      )}

      {showError && (
        <p className="text-xs font-medium" style={{ color: 'var(--sr-red-ink)' }}>
          Este campo es obligatorio para continuar.
        </p>
      )}
    </div>
  );
};
