export const plural = (n, one, many) => (Number(n) === 1 ? one : many)
export const surveyLabels = {
  titulados: 'Titulados',
  empleadores: 'Empleadores',
}
const states = {
  active: 'Activo',
  awaiting_configuration: 'Por configurar',
  configured: 'Configurado',
  needs_review: 'Requiere revisión',
  ready_to_commit: 'Listo para incorporar',
  committed: 'Incorporado',
  replaced: 'Reemplazado',
  failed: 'Falló la lectura',
  reading: 'Leyendo',
  draft: 'Borrador',
  published: 'Publicado',
  completed: 'Finalizado',
  ready: 'Listo',
  respondida: 'Respondida',
  sin_respuesta: 'Sin respuesta',
  no_aplica: 'No aplica',
  indeterminada: 'No corresponde',
  invalida: 'Inválida',
  no_disponible: 'No disponible',
  import: 'Archivo',
  direct: 'Formulario',
  warning: 'Advertencia',
  blocking: 'Bloqueante',
}
export const label = (value) => states[value] || value || '—'
// Nombres de los avisos de revisión de importaciones (códigos del backend).
const issueNames = {
  invalid_value: 'Valor no interpretable',
  out_of_range: 'Valor imposible',
  skip_violation: 'Respuesta fuera de salto',
  required_missing: 'Falta respuesta obligatoria',
  contradiction: 'Respuestas que se contradicen',
  unknown_unit: 'Unidad no confirmada',
  selection_count: 'Cantidad de selecciones',
  pdf_text_clipped: 'Texto recortado en el PDF',
  pdf_text_recovered: 'Completado desde PDF recortado',
  formula_without_cached_value: 'Fórmula sin resultado',
  no_useful_rows: 'Sin respuestas incorporables',
}
export const issueLabel = (code) => issueNames[code] || code || '—'
export const number = (value) =>
  value == null
    ? '—'
    : new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 }).format(value)
export const date = (value) =>
  value
    ? new Intl.DateTimeFormat('es-BO', {
        dateStyle: 'medium',
        timeZone: 'America/La_Paz',
      }).format(new Date(value))
    : '—'
