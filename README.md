# Consulta Programación Fondos Europeos 2028-2034 · Junta de Andalucía (DGFE)

Herramienta online interactiva para la recopilación de necesidades de inversión, alineación estratégica y revisión/propuesta de actuaciones de las Consejerías de la Junta de Andalucía de cara al periodo **2028-2034** (FEDER y FSE+).

Incluye:
- **Consulta guiada en 4 bloques** (estilo Typeform + navegación estructurada por bloques) para las Consejerías y Centros Directivos (Anexo I y Anexo II).
- **Guardado de borradores y recuperación segura** mediante código de trazabilidad + enlace personal.
- **Exportación oficial a PDF** (preparado para firma electrónica / Autofirma, con código de trazabilidad y huella SHA-256) y **Excel (`.xlsx`)**.
- **Estudio de Administración No-Code (`/admin`)**: editor visual de preguntas, gestión de catálogos (Bloque 1, Estrategias Bloque 2, Anexo I, Anexo II FEDER y FSE+), historial de versiones con rollback, seguimiento de cobertura por Consejería y descarga del **Dataset consolidado (`.xlsx`)**.

## Arranque local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` para la consulta y `http://localhost:5173/admin` para el estudio de administración.
