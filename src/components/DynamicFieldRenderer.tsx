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
  const inputBase =
    'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[var(--ja-ink)] transition focus:outline-none focus:ring-2 focus:ring-[var(--ja-green-700)]/25 focus:border-[var(--ja-green-700)]';
  const borderClass = showError ? 'border-[var(--ja-red-700)]' : 'border-[var(--ja-border)]';

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-[var(--ja-ink)]">
        {field.label}
        {field.required && <span className="ml-1 text-[var(--ja-red-700)]">*</span>}
      </label>
      {field.helpText && <p className="text-xs text-[var(--ja-muted)]">{field.helpText}</p>}

      {field.type === 'short_text' && (
        <input
          type="text"
          className={`${inputBase} ${borderClass}`}
          placeholder={field.placeholder || 'Escriba su respuesta...'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'long_text' && (
        <textarea
          rows={3}
          className={`${inputBase} ${borderClass} resize-y`}
          placeholder={field.placeholder || 'Desarrolle su respuesta...'}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'number' && (
        <input
          type="number"
          className={`${inputBase} ${borderClass}`}
          placeholder={field.placeholder || '0'}
          value={typeof value === 'number' || typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      )}

      {field.type === 'date' && (
        <input
          type="date"
          className={`${inputBase} ${borderClass}`}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {field.type === 'dropdown' && (
        <select
          className={`${inputBase} ${borderClass}`}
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
        <div className="grid grid-cols-1 gap-2 pt-1">
          {(field.options || []).map((opt, idx) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)] font-semibold'
                    : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)] text-[var(--ja-ink)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded text-xs font-mono-code font-semibold border ${
                      selected
                        ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                        : 'bg-[var(--ja-bg)] text-[var(--ja-muted)] border-[var(--ja-border)]'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </span>
                {selected && <Check size={16} weight="bold" className="text-[var(--ja-green-700)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'multi_select' && (
        <div className="flex flex-wrap gap-2 pt-1">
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-sm transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white font-medium'
                    : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)] text-[var(--ja-ink)]'
                }`}
              >
                {selected && <Check size={14} weight="bold" />}
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'yes_no' && (
        <div className="grid grid-cols-2 gap-2.5 max-w-xs pt-1">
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
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)] font-semibold'
                    : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)]'
                }`}
              >
                {selected && <Check size={15} weight="bold" className="text-[var(--ja-green-700)]" />}
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {field.type === 'scale' && (
        <div className="flex items-center gap-2 pt-1">
          {[1, 2, 3, 4, 5].map((n) => {
            const selected = value === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                className={`h-10 w-11 rounded-xl border text-sm font-semibold transition ${
                  selected
                    ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                    : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)] text-[var(--ja-ink)]'
                }`}
              >
                {n}
              </button>
            );
          })}
          <span className="ml-2 text-xs text-[var(--ja-muted)]">1 (mín.) · 5 (máx.)</span>
        </div>
      )}

      {showError && (
        <p className="text-xs font-medium text-[var(--ja-red-700)]">
          Este campo es obligatorio para continuar.
        </p>
      )}
    </div>
  );
};
