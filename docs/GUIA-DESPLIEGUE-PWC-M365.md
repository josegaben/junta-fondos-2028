# Consulta Fondos Europeos 2028-2034 (Junta de Andalucía · DGFE)
## Guía ejecutiva y de despliegue en entorno PwC / Microsoft 365

---

## 1. Resumen funcional para el equipo (sin tecnicismos)

Esta aplicación web convierte el documento oficial de consulta de la **Dirección General de Fondos Europeos (DGFE)** para la programación **2028-2034** (FEDER y FSE+) en un formulario online claro, rápido y oficial para las **Consejerías y Centros Directivos** de la Junta de Andalucía.

### Qué puede hacer cada persona que recibe la consulta
- **Completar la consulta en 4 pasos guiados**:
  1. **Identificación y contexto**: selección de Consejería, Centro Directivo y Fondo (Anexo I) y preguntas iniciales de contexto.
  2. **Alineación estratégica**: elección de las estrategias e instrumentos vinculados.
  3. **Revisión y propuestas de actuaciones**: decisión para cada actuación (Eliminar, Mantener, Mantener con modificaciones o Proponer una nueva actuación) según el Anexo II (FEDER y FSE+).
  4. **Resumen y firma**: descarga automática del documento **PDF oficial** listo para firma electrónica (Autofirma / portafirmas), descarga en **Excel (`.xlsx`)** y opción de volver a adjuntar el PDF ya firmado.
- **Guardar borradores y retomarlos más tarde**: cada consulta genera un código único de trazabilidad y un enlace privado para seguir rellenándola sin perder datos.

### Qué puede cambiar el equipo sin saber programar (Panel `/admin`)
Cualquier persona con permiso de administración puede entrar en `/admin` y modificar la herramienta de forma visual, igual que en un formulario tipo Typeform:
- **Estilo de presentación**: alternar entre **Ficha por pasos (formato Junta)** o **Pregunta a pregunta (estilo Typeform)**.
- **Textos y preguntas**: editar los títulos de los 4 pasos, cambiar textos de ayuda, modificar las 4 decisiones del Bloque 3 y añadir, ocultar o reordenar preguntas.
- **Catálogos oficiales**: actualizar Consejerías, Centros Directivos, estrategias y tablas FEDER/FSE+ sin tocar código.
- **Historial y deshacer**: cada publicación guarda una copia de la versión anterior; si algo no convence, se restaura en un clic.
- **Seguimiento y Excel consolidado**: consultar qué Consejerías han respondido y descargar todas las respuestas en un único **Excel (`.xlsx`)**.

### Cómo acceder al entorno privado de revisión
- **Dirección de la consulta (entorno de pruebas)**: `https://japrueba.zaxworld.com`
- **Panel de administración**: `https://japrueba.zaxworld.com/admin`
- **Privacidad**: este entorno de revisión **no aparece en Google ni en buscadores**, solo es accesible con el enlace directo y solicita la **clave de acceso facilitada en el correo**.
- **Nota de seguridad**: por buena práctica, las contraseñas nunca se escriben dentro de este documento ni en el código de la aplicación.

---

## 2. Guía de paso a producción en Microsoft 365 / PwC (para compartir con IT / Cloud)

Actualmente el entorno de pruebas funciona en Vercel únicamente para que el equipo pueda revisar y validar la herramienta. Para la fase oficial con datos de la Junta de Andalucía, la aplicación está preparada para trasladarse al entorno corporativo de **PwC / Microsoft 365 / Azure** con cambios mínimos.

### Dónde se alojan las respuestas en el entorno Microsoft 365
Como las personas que responden pertenecen a la Junta de Andalucía (usuarios externos al entorno interno de PwC), el navegador nunca debe escribir directamente en SharePoint: siempre lo hace la propia aplicación a través de un servidor seguro con credenciales privadas.

Existen **3 opciones** dentro del ecosistema Microsoft:

| Opción | Dónde viven los datos | Ventajas principales | Qué se necesita de IT |
| :--- | :--- | :--- | :--- |
| **Opción A (Recomendada)** | **Azure Blob Storage privado** (región Spain Central / Madrid) + Excel bajo demanda o volcado opcional a SharePoint/Teams | Más rápida de activar, muy segura y pensada para lectura/edición de borradores y PDFs firmados. Mínimo cambio técnico. | 1 Azure App Service (Node 22) + 1 Azure Storage Account privado con Managed Identity |
| **Opción B (100% Microsoft 365)** | **SharePoint Online** (biblioteca para JSON y PDFs firmados + lista opcional con resumen de envíos) | Todo reside directamente en un sitio de SharePoint o equipo de Teams, listo para filtrar o conectar con Power BI. | 1 Azure App Service (Node 22) + 1 App Registration en Entra ID con permiso acotado `Sites.Selected` |
| **Opción C (Complementaria / puente)** | **Power Automate** hacia Lista de SharePoint o Excel + avisos en Teams | Permite recibir alertas automáticas en Teams o crear una fila en SharePoint cada vez que llega una respuesta. | 1 flujo HTTP en Power Automate (recomendable usarlo junto a la Opción A o B como almacén maestro) |

### Cómo se despliega luego desde el entorno de PwC
Para evitar problemas habituales en portátiles corporativos (sin permisos de administrador, proxy/Zscaler o restricciones sobre cuentas personales), el proceso recomendado no depende de publicar desde el portátil:

1. **Alojar el código en el repositorio interno de PwC** (Azure DevOps Repos o GitHub Enterprise corporativo), subiendo una copia limpia del proyecto (sin carpetas locales ni contraseñas).
2. **Automatizar la publicación (CI/CD)**: configurar un Azure Pipeline o GitHub Action para que, cada vez que se suba un cambio aprobado (`git push`), la plataforma compile (`npm ci && npm run build`) y actualice automáticamente el servicio en **Azure App Service (Linux, Node 22)** o **Azure Static Web Apps**.
3. **Trabajo en local (solo si alguien del equipo técnico quiere modificar código)**: basta con tener Node.js LTS (20 o 22) y Git (si existe proxy corporativo SSL, configurar `NODE_EXTRA_CA_CERTS`). En local, `npm run dev` funciona sin depender de la nube.
4. **Adaptación técnica mínima para salir de Vercel**:
   - Añadir un pequeño archivo de arranque (`server.mjs`, aprox. 50 líneas) que sirva la web compilada (`dist/`) y los 4 servicios existentes en `api/` (`config`, `auth`, `responses`, `signed-pdf`).
   - Conectar el almacenamiento elegido (Azure Blob o SharePoint Graph) en un único archivo central: `api/_lib/storage.ts` (solo 6 funciones: leer/escribir JSON, leer/escribir archivos, borrar y listar).
   - *(Opcional recomendable)*: proteger el acceso al panel `/admin` con inicio de sesión corporativo **Microsoft Entra ID (SSO)**, manteniendo el formulario público accesible para las Consejerías.

### Resumen rápido: qué pedirle a IT / Cloud de PwC (4 puntos)
1. **Alojamiento web**: 1 **Azure App Service (Linux, Node 22)** en región **Spain Central (Madrid)** o **West Europe**, con HTTPS público para las Consejerías.
2. **Almacén de respuestas y PDFs firmados**:
   - **Opción A**: 1 **Azure Storage Account** (contenedor privado) vinculado con Managed Identity.
   - **Opción B**: 1 **sitio de SharePoint** del proyecto + **App Registration (Microsoft Entra ID)** con permiso `Sites.Selected` solo sobre ese sitio.
3. **Repositorio y publicación automática**: 1 proyecto en Azure DevOps Repos o GitHub Enterprise con pipeline de despliegue automático al App Service.
4. **Variables de seguridad en el servidor** (nunca en el código): `ADMIN_MASTER_KEY`, `SESSION_SECRET` y la conexión del almacén elegido. *(Opcional)*: `SITE_ACCESS_PASSWORD` si se desea mantener clave de entrada también durante pruebas internas.

---

*Documento preparado para la revisión interna del equipo y coordinación con IT / Cloud (Junta de Andalucía · DGFE · Programación 2028-2034).*
