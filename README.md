# Consulta Programación Fondos Europeos 2028-2034 · Junta de Andalucía (DGFE)

Herramienta online interactiva para la recopilación de retos estratégicos, instrumentos andaluces y revisión/propuesta de actuaciones de las Consejerías de la Junta de Andalucía de cara al periodo **2028-2034** (FEDER y FSE+).

## Características principales

- **Consulta guiada en 4 bloques** (navegación estructurada por pasos y modo pregunta a pregunta tipo Typeform):
  1. **Identificación de la Consejería** y datos de contacto de quien cumplimenta.
  2. **Alineación estratégica y retos 2028-2034** (referencia 2021-2027) vinculados a instrumentos andaluces en texto libre con estado (*Vigente* / *En elaboración* / *Con aprobación prevista*).
  3. **Revisión y propuesta de actuaciones** para FEDER (*OP → OE → Tipo de actuación*) y FSE+ (*Prioridad → OE → Tipo de actuación*), opción «Nueva actuación» e *Importe estimado (€)*.
  4. **Resumen completo, confirmación y firma electrónica** con descarga automática del PDF oficial (código de trazabilidad, huella SHA-256, enlace para retomar y diligencia provisional de Viceconsejería).
- **Guardado de borradores y recuperación** mediante código de trazabilidad + enlace personal.
- **Modo ejemplo en 1 clic** para demostraciones y revisión sin modificar datos reales.
- **Estudio de Administración No-Code (`/admin`)**: editor visual de preguntas, gestión de catálogos, historial de versiones con rollback, seguimiento por Consejería y descarga del **Dataset consolidado (`.xlsx`)**.

## Arranque local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` para la consulta y `http://localhost:5173/admin` para el estudio de administración.

## Variables de entorno (despliegue con servidor)

Copia `.env.example` a `.env.local` y configura tus propios valores:

- `ADMIN_MASTER_KEY`: clave maestra para el acceso inicial a `/admin` (obligatoria en producción).
- `SESSION_SECRET`: secreto aleatorio para firmar cookies de sesión.
- `SITE_ACCESS_PASSWORD`: *(opcional)* contraseña global para proteger una vista previa privada.
- `BLOB_READ_WRITE_TOKEN`: *(opcional)* token de almacenamiento privado para funciones serverless.

> **Nota sobre GitHub Pages:** el despliegue estático en GitHub Pages funciona completamente en modo navegador (`localStorage`), sin backend compartido ni credenciales de servidor. Es ideal para demostraciones y revisión funcional del cuestionario, la generación del PDF oficial y la exportación a Excel.
