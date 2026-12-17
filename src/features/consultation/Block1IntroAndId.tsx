import React, { useMemo } from 'react';
import {
  ArrowRight,
  ArrowSquareOut,
  Buildings,
  CalendarCheck,
  CheckCircle,
  Info,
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
    if (exists && current.length === 1) return; // siempre al menos un fondo activo
    const next = exists ? current.filter((f) => f !== fund) : [...current, fund];
    onUpdateRespondent({ selectedFunds: next });
  };

  return (
    <div className="space-y-6">
      {/* Cabecera Bloque 1 */}
      <section className="ja-card overflow-hidden">
        <div className="ja-band-header px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Info size={20} weight="bold" />
            <h2 className="font-display font-bold text-base sm:text-lg">
              Bloque 1. {config.block1.introHeading}
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/80 text-[var(--ja-green-900)]">
            Contexto e identificación
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm sm:text-base leading-relaxed text-[var(--ja-ink)]">
            {config.block1.introLead}
          </p>

          <div className="rounded-xl bg-[var(--ja-green-50)] border border-[var(--ja-green-200)] p-4">
            <h3 className="text-sm font-display font-bold text-[var(--ja-green-900)] mb-1">
              Propuesta de Plan Nacional y Regional de Colaboración (PCNR) 2028-2034
            </h3>
            <p className="text-sm text-[var(--ja-ink)] leading-relaxed">{config.block1.pcnrSummary}</p>
          </div>

          <div
            className="rounded-xl p-4 flex items-start gap-3"
            style={{
              backgroundColor: 'var(--ja-amber-100)',
              border: '1px solid var(--ja-amber-200)',
            }}
          >
            <WarningCircle size={20} weight="fill" className="text-[var(--ja-amber-700)] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#5c3d00] leading-relaxed">
              {config.block1.provisionalNotice}
            </p>
          </div>

          {/* Enlaces de referencia */}
          {config.block1.referenceLinks.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ja-muted)] mb-2.5">
                Documentación y propuestas reglamentarias de referencia
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {config.block1.referenceLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-xl border border-[var(--ja-border)] bg-white p-3.5 hover:border-[var(--ja-green-600)] hover:bg-[var(--ja-green-50)]/50 transition flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--ja-green-900)] group-hover:underline">
                        {link.title}
                      </div>
                      <p className="text-xs text-[var(--ja-muted)] mt-0.5 line-clamp-2">{link.description}</p>
                    </div>
                    <ArrowSquareOut
                      size={16}
                      className="text-[var(--ja-green-700)] shrink-0 mt-0.5"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Hitos temporales */}
          {config.block1.milestones.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ja-muted)] mb-2.5 flex items-center gap-1.5">
                <CalendarCheck size={15} className="text-[var(--ja-green-700)]" />
                Calendario de hitos de la consulta
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {config.block1.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-3"
                  >
                    <div className="text-xs font-bold text-[var(--ja-green-700)]">{m.dateLabel}</div>
                    <div className="text-sm font-semibold text-[var(--ja-ink)] mt-0.5">{m.title}</div>
                    {m.description && (
                      <p className="text-xs text-[var(--ja-muted)] mt-1">{m.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Identificación del Centro Directivo */}
      <section className="ja-card p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--ja-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <Buildings size={22} weight="duotone" className="text-[var(--ja-green-700)]" />
            <div>
              <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
                Identificación de la Consejería y Centro Directivo
              </h3>
              <p className="text-xs text-[var(--ja-muted)]">
                Seleccione su Consejería y Centro Directivo conforme al Anexo I (FEDER / FSE+ 2021-2027).
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--ja-amber-100)] text-[var(--ja-amber-700)]">
            Anexo I
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Consejería <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <select
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ja-green-700)]/25 ${
                showValidationErrors && !response.respondent.consejeriaId
                  ? 'border-[var(--ja-red-700)]'
                  : 'border-[var(--ja-border)]'
              }`}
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
              <p className="text-xs text-[var(--ja-red-700)] mt-1">Seleccione una Consejería.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Centro Directivo / Organismo <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <select
              disabled={!response.respondent.consejeriaId}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm disabled:bg-[var(--ja-bg)] disabled:text-[var(--ja-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ja-green-700)]/25 ${
                showValidationErrors && !response.respondent.centroDirectivoId
                  ? 'border-[var(--ja-red-700)]'
                  : 'border-[var(--ja-border)]'
              }`}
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
              <p className="text-xs text-[var(--ja-red-700)] mt-1">Seleccione un Centro Directivo.</p>
            )}
          </div>
        </div>

        {response.respondent.centroDirectivoId === '__otro__' && (
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Nombre del Centro Directivo u organismo <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <input
              type="text"
              className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3.5 py-2.5 text-sm"
              placeholder="Indique la denominación exacta del Centro Directivo"
              value={response.respondent.customCentroDirectivo || ''}
              onChange={(e) => onUpdateRespondent({ customCentroDirectivo: e.target.value })}
            />
          </div>
        )}

        {/* Fondos aplicables */}
        <div className="rounded-xl bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[var(--ja-ink)]">
              Programas de aplicación en la consulta (FEDER / FSE+)
            </div>
            <p className="text-xs text-[var(--ja-muted)]">
              Preseleccionado según el Anexo I (Tabla 1, 2 y 3). Puede activar o ajustar ambos ámbitos si procede.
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                      : 'border-[var(--ja-border)] bg-white text-[var(--ja-muted)] hover:border-[var(--ja-green-600)]'
                  }`}
                >
                  {active && <CheckCircle size={15} weight="fill" />}
                  {fund}
                </button>
              );
            })}
          </div>
        </div>

        {/* Datos de contacto */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Persona responsable de la cumplimentación <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <input
              type="text"
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm ${
                showValidationErrors && !response.respondent.contactName.trim()
                  ? 'border-[var(--ja-red-700)]'
                  : 'border-[var(--ja-border)]'
              }`}
              placeholder="Nombre y apellidos"
              value={response.respondent.contactName}
              onChange={(e) => onUpdateRespondent({ contactName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Cargo / Puesto <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <input
              type="text"
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm ${
                showValidationErrors && !response.respondent.contactRole.trim()
                  ? 'border-[var(--ja-red-700)]'
                  : 'border-[var(--ja-border)]'
              }`}
              placeholder="Ej. Dirección General / Jefatura de Servicio"
              value={response.respondent.contactRole}
              onChange={(e) => onUpdateRespondent({ contactRole: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Correo electrónico oficial <span className="text-[var(--ja-red-700)]">*</span>
            </label>
            <input
              type="email"
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm ${
                showValidationErrors && !response.respondent.contactEmail.trim()
                  ? 'border-[var(--ja-red-700)]'
                  : 'border-[var(--ja-border)]'
              }`}
              placeholder="nombre.apellido@juntadeandalucia.es"
              value={response.respondent.contactEmail}
              onChange={(e) => onUpdateRespondent({ contactEmail: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--ja-ink)] mb-1">
              Teléfono de contacto (opcional)
            </label>
            <input
              type="tel"
              className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3.5 py-2.5 text-sm"
              placeholder="Ej. 955 000 000"
              value={response.respondent.contactPhone || ''}
              onChange={(e) => onUpdateRespondent({ contactPhone: e.target.value })}
            />
          </div>
        </div>

        {/* Preguntas personalizadas de Bloque 1 configurables por Admin */}
        {block1Fields.length > 0 && (
          <div className="pt-3 border-t border-[var(--ja-border)] space-y-4">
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

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white font-semibold px-5 py-2.5 text-sm transition shadow-sm"
          >
            Continuar al Bloque 2: Alineación estratégica
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
