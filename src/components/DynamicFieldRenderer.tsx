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
    ? { borderColor: 'var(--ja-red-ink)', boxShadow: '0 0 0 2px rgba(166, 33, 24, 0.14)' }
    : undefined;

  const isEuroAmount = field.systemKey === 'importe_estimado';

  return (
    <div className="space-y-2">
      <label className="block text-[15px] font-bold text-[var(--ja-ink)] leading-snug">
        {field.label}
        {field.required ? (
          <span className="ml-1 text-[var(--ja-red-ink)]" aria-hidden="true">*</span>
        ) : !/\(opcional\)\s*$/i.test(field.label.trim()) ? (
          <span className="ml-1.5 text-xs font-normal text-[var(--ja-muted)]">(opcional)</span>
        ) : null}
      </label>
      {field.helpText && (
        <p className="text-[13px] text-[var(--ja-secondary)] leading-relaxed bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
          {field.helpText}
        </p>
      )}

      {field.type === 'short_text' && (
        <input
          type="text"
          className="ja-input"
          style={errStyle}
          placeholder={field.placeholder || 'Escriba su respuesta'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'long_text' && (
        <textarea
          rows={3}
          className="ja-input resize-y"
          style={errStyle}
          placeholder={field.placeholder || 'Escriba el detalle correspondiente'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'number' && (
        <div className="relative">
          <input
            type="number"
            min={isEuroAmount ? 0 : undefined}
            step="any"
            className="ja-input tabular-nums"
            style={{ ...errStyle, ...(isEuroAmount ? { paddingRight: '2.5rem' } : {}) }}
            placeholder={field.placeholder || '0'}
            value={typeof value === 'number' || typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          />
          {isEuroAmount && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--ja-muted)]">
              €
            </span>
          )}
        </div>
      )}

      {field.type === 'date' && (
        <input
          type="date"
          className="ja-input tabular-nums"
          style={errStyle}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'dropdown' && (
        <select
          className="ja-input"
          style={errStyle}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Seleccione una opción</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.type === 'single_select' && (
        <div className="space-y-2 pt-0.5">
          {(field.options || []).map((opt) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`w-full flex items-center gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-[14.5px] transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-ink)] font-semibold'
                    : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)] hover:text-[var(--ja-ink)]'
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-full border shrink-0 ${
                    selected
                      ? 'border-[var(--ja-green-700)] bg-white'
                      : 'border-[#9aa8a0] bg-white'
                  }`}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-[var(--ja-green-700)]" />}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'multi_select' && (
        <div className="space-y-2 pt-0.5">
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
                className={`w-full flex items-center gap-3 rounded-[6px] border px-3.5 py-2 text-left text-[14px] transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-ink)] font-semibold'
                    : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)]'
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border shrink-0 ${
                    selected
                      ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                      : 'border-[#9aa8a0] bg-white'
                  }`}
                >
                  {selected && <Check size={11} weight="bold" />}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'yes_no' && (
        <div className="flex gap-2.5 pt-0.5">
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
                className={`inline-flex items-center gap-2 rounded-[6px] border px-4 py-2 text-sm font-semibold min-w-[96px] justify-center transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)]'
                    : 'border-[var(--ja-border-input)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)]'
                }`}
              >
                {selected && <Check size={14} weight="bold" className="text-[var(--ja-green-700)]" />}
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
                className={`h-10 w-11 rounded-[6px] border text-sm font-semibold tabular-nums transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                    : 'border-[var(--ja-border-input)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-green-700)]'
                }`}
              >
                {n}
              </button>
            );
          })}
          <span className="ml-2 text-xs text-[var(--ja-muted)]">1 (mínimo) · 5 (máximo)</span>
        </div>
      )}

      {showError && (
        <p className="text-[13px] font-medium" style={{ color: 'var(--ja-red-ink)' }}>
          Este campo es obligatorio para continuar.
        </p>
      )}
    </div>
  );
};
