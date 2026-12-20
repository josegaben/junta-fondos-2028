import React, { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Buildings,
  CheckCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  FundType,
} from '../../types/schema';
import { getActiveFieldsForBlock, isFieldMissing } from '../../utils/helpers';

interface Block1IntroAndIdProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateRespondent: (patch: Partial<ConsultationResponse['respondent']>) => void;
  onUpdateBlock1Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onNext: () => void;
  showValidationErrors: boolean;
}

export const Block1IntroAndId: React.FC<Block1IntroAndIdProps> = ({
  config,
  response,
  onUpdateRespondent,
  onUpdateBlock1Answer,
  onNext,
  showValidationErrors,
}) => {
  const activeConsejerias = useMemo(
    () => config.consejerias.filter((c) => c.active),
    [config.consejerias],
  );

  const filteredCentros = useMemo(() => {
    if (!response.respondent.consejeriaId) return [];
    return config.centrosDirectivos.filter(
      (cd) => cd.active && cd.consejeriaId === response.respondent.consejeriaId,
    );
  }, [config.centrosDirectivos, response.respondent.consejeriaId]);

  const block1Fields = useMemo(() => getActiveFieldsForBlock(config, 'block1'), [config]);

  const handleSelectConsejeria = (consejeriaId: string) => {
    const found = activeConsejerias.find((c) => c.id === consejeriaId);
    onUpdateRespondent({
      consejeriaId,
      consejeriaName: found?.name || '',
      centroDirectivoId: '',
      centroDirectivoName: '',
      customCentroDirectivo: '',
    });
  };

  const handleSelectCentro = (centroId: string) => {
    if (centroId === '__otro__') {
      onUpdateRespondent({
        centroDirectivoId: '__otro__',
        centroDirectivoName: 'Otro Centro Directivo',
        selectedFunds: ['FEDER'],
      });
      return;
    }
    const cd = config.centrosDirectivos.find((c) => c.id === centroId);
    onUpdateRespondent({
      centroDirectivoId: centroId,
      centroDirectivoName: cd?.name || '',
      customCentroDirectivo: '',
      selectedFunds: cd && cd.funds.length > 0 ? [...cd.funds] : ['FEDER'],
    });
  };

  const toggleFund = (fund: FundType) => {
    const current = response.respondent.selectedFunds;
    const exists = current.includes(fund);
    if (exists && current.length === 1) return;
    const next = exists ? current.filter((f) => f !== fund) : [...current, fund];
    onUpdateRespondent({ selectedFunds: next });
  };

  return (
    <div className="space-y-8">
      {/* Editorial Bloque 1 */}
      <section className="sr-card p-6 sm:p-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--sr-border)] pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.08em] text-[var(--ja-accent)]">
              Bloque 01 · Marco 2028-2034
            </div>
            <h2 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.035em] leading-[1.1] text-[var(--sr-ink)]">
              {config.block1.introHeading}
            </h2>
          </div>
          <span className="text-xs font-mono-code text-[var(--sr-ink-muted)] shrink-0">
            Contexto e identificación
          </span>
        </div>

        <p className="text-sm sm:text-[15.5px] leading-[1.65] text-[var(--sr-ink-secondary)] max-w-[70ch]">
          {config.block1.introLead}
        </p>

        {/* PCNR + Aviso provisional en dos columnas asimétricas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-5 space-y-2">
            <div className="text-xs font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
              Arquitectura única PCNR
            </div>
            <h3 className="text-base font-semibold tracking-[-0.02em] text-[var(--sr-ink)]">
              Plan Nacional y Regional de Colaboración 2028-2034
            </h3>
            <p className="text-sm text-[var(--sr-ink-secondary)] leading-relaxed">
              {config.block1.pcnrSummary}
            </p>
          </div>

          <div className="lg:col-span-5 rounded-[12px] p-5 flex flex-col justify-between gap-3 sr-badge-amber">
            <div className="flex items-center gap-2 text-xs font-mono-code uppercase tracking-[0.06em]">
              <WarningCircle size={16} weight="fill" />
              Aviso reglamentario
            </div>
            <p className="text-xs sm:text-[13px] leading-relaxed opacity-95">
              {config.block1.provisionalNotice}
            </p>
          </div>
        </div>

        {/* Hitos temporales — fila arquitectónica */}
        {config.block1.milestones.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="text-xs font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
              Calendario de hitos
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--sr-border)] rounded-[12px] overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[var(--sr-border)]">
              {config.block1.milestones.map((m, idx) => (
                <div key={m.id} className="p-4 sm:p-5 bg-[var(--sr-bg-surface)] flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-code">
                      <span className="text-[var(--ja-accent)]">0{idx + 1}</span>
                      <span className="text-[var(--sr-ink-muted)] tabular-nums">{m.dateLabel}</span>
                    </div>
                    <div className="text-sm font-semibold tracking-[-0.015em] text-[var(--sr-ink)] leading-snug">
                      {m.title}
                    </div>
                  </div>
                  {m.description && (
                    <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed">{m.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Enlaces de referencia */}
        {config.block1.referenceLinks.length > 0 && (
          <div className="space-y-3">
            <div className="text-xs font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
              Documentación y reglamentos de referencia
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {config.block1.referenceLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 hover:border-[var(--sr-border-strong)] transition flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--sr-ink)] group-hover:underline underline-offset-4">
                      {link.title}
                    </div>
                    <p className="text-xs text-[var(--sr-ink-muted)] mt-1 line-clamp-2 leading-relaxed">
                      {link.description}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={16}
                    className="text-[var(--sr-ink-muted)] group-hover:text-[var(--sr-ink)] shrink-0 mt-0.5 transition"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Identificación del Centro Directivo */}
      <section className="sr-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sr-border)] pb-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-[8px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] flex items-center justify-center text-[var(--sr-ink)]">
              <Buildings size={18} />
            </div>
            <div>
              <h3 className="font-display font-semibold text-lg tracking-[-0.025em] text-[var(--sr-ink)]">
                Identificación de la Consejería y Centro Directivo
              </h3>
              <p className="text-xs text-[var(--sr-ink-muted)]">
                Seleccione su órgano gestor conforme al Anexo I (FEDER / FSE+ 2021-2027).
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono-code px-2.5 py-1 rounded-[6px] sr-badge-amber">
            ANEXO I
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Consejería <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <select
              className="sr-input"
              style={
                showValidationErrors && !response.respondent.consejeriaId
                  ? { borderColor: 'var(--sr-red-ink)' }
                  : undefined
              }
              value={response.respondent.consejeriaId}
              onChange={(e) => handleSelectConsejeria(e.target.value)}
            >
              <option value="">Seleccione Consejería...</option>
              {activeConsejerias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {showValidationErrors && !response.respondent.consejeriaId && (
              <p className="text-xs" style={{ color: 'var(--sr-red-ink)' }}>
                Seleccione una Consejería.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Centro Directivo / Organismo <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <select
              disabled={!response.respondent.consejeriaId}
              className="sr-input"
              style={
                showValidationErrors && !response.respondent.centroDirectivoId
                  ? { borderColor: 'var(--sr-red-ink)' }
                  : undefined
              }
              value={response.respondent.centroDirectivoId}
              onChange={(e) => handleSelectCentro(e.target.value)}
            >
              <option value="">
                {response.respondent.consejeriaId
                  ? 'Seleccione Centro Directivo...'
                  : 'Primero elija una Consejería'}
              </option>
              {filteredCentros.map((cd) => (
                <option key={cd.id} value={cd.id}>
                  {cd.name} ({cd.funds.join(' + ')})
                </option>
              ))}
              <option value="__otro__">Otro Centro Directivo no listado...</option>
            </select>
            {showValidationErrors && !response.respondent.centroDirectivoId && (
              <p className="text-xs" style={{ color: 'var(--sr-red-ink)' }}>
                Seleccione un Centro Directivo.
              </p>
            )}
          </div>
        </div>

        {response.respondent.centroDirectivoId === '__otro__' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Nombre del Centro Directivo u organismo <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <input
              type="text"
              className="sr-input"
              placeholder="Indique la denominación exacta del Centro Directivo"
              value={response.respondent.customCentroDirectivo || ''}
              onChange={(e) => onUpdateRespondent({ customCentroDirectivo: e.target.value })}
            />
          </div>
        )}

        {/* Fondos aplicables con chips prismáticos */}
        <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--sr-ink)]">
              Programas de aplicación (FEDER / FSE+)
            </div>
            <p className="text-xs text-[var(--sr-ink-muted)] mt-0.5">
              Preseleccionado según el Anexo I. Puede activar o ajustar ambos ámbitos si procede.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(['FEDER', 'FSE+'] as FundType[]).map((fund) => {
              const active = response.respondent.selectedFunds.includes(fund);
              return (
                <button
                  key={fund}
                  type="button"
                  onClick={() => toggleFund(fund)}
                  className={`sr-chip font-mono-code font-semibold px-4 py-2 ${
                    active ? 'sr-chip-selected' : ''
                  }`}
                >
                  {active && <CheckCircle size={14} weight="fill" />}
                  {fund}
                </button>
              );
            })}
          </div>
        </div>

        {/* Datos de contacto */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Persona responsable de la cumplimentación <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <input
              type="text"
              className="sr-input"
              style={
                showValidationErrors && !response.respondent.contactName.trim()
                  ? { borderColor: 'var(--sr-red-ink)' }
                  : undefined
              }
              placeholder="Nombre y apellidos"
              value={response.respondent.contactName}
              onChange={(e) => onUpdateRespondent({ contactName: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Cargo / Puesto <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <input
              type="text"
              className="sr-input"
              style={
                showValidationErrors && !response.respondent.contactRole.trim()
                  ? { borderColor: 'var(--sr-red-ink)' }
                  : undefined
              }
              placeholder="Ej. Dirección General / Jefatura de Servicio"
              value={response.respondent.contactRole}
              onChange={(e) => onUpdateRespondent({ contactRole: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Correo electrónico oficial <span className="text-[var(--ja-accent)]">*</span>
            </label>
            <input
              type="email"
              className="sr-input"
              style={
                showValidationErrors && !response.respondent.contactEmail.trim()
                  ? { borderColor: 'var(--sr-red-ink)' }
                  : undefined
              }
              placeholder="nombre.apellido@juntadeandalucia.es"
              value={response.respondent.contactEmail}
              onChange={(e) => onUpdateRespondent({ contactEmail: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
              Teléfono de contacto (opcional)
            </label>
            <input
              type="tel"
              className="sr-input tabular-nums"
              placeholder="Ej. 955 000 000"
              value={response.respondent.contactPhone || ''}
              onChange={(e) => onUpdateRespondent({ contactPhone: e.target.value })}
            />
          </div>
        </div>

        {/* Preguntas personalizadas de Bloque 1 */}
        {block1Fields.length > 0 && (
          <div className="pt-5 border-t border-[var(--sr-border)] space-y-5">
            {block1Fields.map((field) => (
              <DynamicFieldRenderer
                key={field.id}
                field={field}
                value={response.block1Answers[field.id]}
                onChange={(val) => onUpdateBlock1Answer(field.id, val)}
                showError={showValidationErrors && isFieldMissing(field, response.block1Answers[field.id])}
              />
            ))}
          </div>
        )}

        <div className="flex justify-end pt-3">
          <button type="button" onClick={onNext} className="sr-btn-primary-lg">
            <span>Continuar al Bloque 2</span>
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
