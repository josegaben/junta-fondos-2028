import React from 'react';

interface JuntaLogoProps {
  subtitle?: string;
}

/** Wordmark editorial minimalista estilo speedrun.a16z.com */
export const JuntaLogo: React.FC<JuntaLogoProps> = ({ subtitle }) => {
  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <div
        className="w-7 h-7 rounded-[7px] shrink-0 flex items-center justify-center"
        style={{
          background: 'var(--sr-bg-elevated)',
          border: '1px solid var(--sr-border-strong)',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 28" className="w-4 h-4" fill="none">
          <path d="M14 3L4.5 24H9.6L14 13.2L18.4 24H23.5L14 3Z" fill="var(--sr-ink)" />
          <rect x="10.2" y="19.6" width="7.6" height="2.6" rx="0.8" fill="var(--ja-accent)" />
        </svg>
      </div>
      <div className="min-w-0 leading-none">
        <div className="font-condensed font-bold text-[15px] tracking-[0.04em] text-[var(--sr-ink)] whitespace-nowrap">
          Junta de Andalucía
        </div>
        {subtitle && (
          <div className="text-[11px] text-[var(--sr-ink-muted)] truncate mt-0.5 max-w-[230px]">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};

interface JuntaGlassCubeProps {
  size?: number;
}

/** Emblema cubo de cristal biselado inspirado en el cubo 3D de speedrun.a16z.com */
export const JuntaGlassCube: React.FC<JuntaGlassCubeProps> = ({ size = 68 }) => {
  return (
    <div
      className="sr-cube-emblem shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div className="sr-cube-emblem-inner relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(45,212,124,0.12) 100%)',
          }}
        />
        <svg viewBox="0 0 36 36" className="w-8 h-8 relative z-10" fill="none">
          <path d="M18 4L6 30H12.2L18 16.2L23.8 30H30L18 4Z" fill="var(--sr-ink)" />
          <rect x="13.2" y="24.2" width="9.6" height="3.2" rx="1" fill="var(--ja-accent)" />
        </svg>
      </div>
    </div>
  );
};
