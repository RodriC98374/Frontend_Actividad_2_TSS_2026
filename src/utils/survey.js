export const answerStates = [
  'respondida',
  'sin_respuesta',
  'no_aplica',
  'indeterminada',
  'invalida',
  'no_disponible',
]
export const editableStates = answerStates.slice(0, 4)
export function displayValue(value, field) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (Array.isArray(value))
    return value.map((v) => displayValue(v, field)).join(', ')
  if (field?.type === 'number' && field?.unit) return `${value} ${field.unit}`
  return field?.options?.find((o) => o.code === value)?.label || String(value)
}
export function buildMapping(columns, mapping, firstColumn, lastColumn) {
  return columns
    .filter(
      (c) => c.column_index >= firstColumn && c.column_index <= lastColumn,
    )
    .map((c) => {
      const field = mapping[c.column_index]
      return field
        ? { column_index: c.column_index, role: 'field', field_id: field }
        : { column_index: c.column_index, role: 'ignore' }
    })
}
// Valores posibles de las preguntas numéricas; deben coincidir con Normalizer::RANGES del backend.
export const numberRanges = { T12: [0, 50] }
const workers = ['organizacion', 'emprendimiento_tiempo_completo']
// Preguntas del trabajo actual (solo quien trabaja en una organización) y de quien no trabaja.
const currentJob = ['T35', 'T36', 'T37', 'T38', 'T39', 'T40', 'T41', 'T42', 'T43', 'T44', 'T45', 'T46', 'T47']
const notWorking = ['T48', 'T49']
// El rubro (T36) no trae «Otro»: el formulario lo agrega y entonces pide T37. Al enviar, T36 va vacío.
export const otherRubro = 'otro_rubro'
export function isCaptureFieldRequired(id, answers, requiredFields = []) {
  if (requiredFields.includes(id)) return true
  // Quien trabaja en una organización debe indicar cuánto tardó en conseguir su primer trabajo.
  if (id === 'T21') return answers.T14 === 'organizacion'
  return false
}
// Debe coincidir con Normalizer::consistency del backend: si el trabajo actual es el primer empleo, desde la titulación hubo uno solo.
export function consistencyError(values) {
  if (values.T20 === true && ['2', '3', 'mas_de_3'].includes(values.T22))
    return 'Indicaste que tu trabajo actual es tu primer empleo: desde que te titulaste tuviste un solo empleo. Revisa una de las dos respuestas.'
  return null
}
export function rangeError(field, value) {
  const range = numberRanges[field.id]
  if (!range || value === null || value === undefined || value === '') return null
  const [min, max] = range
  return value < min || value > max
    ? `«${field.label}» admite valores de ${min} a ${max}.`
    : null
}
export function isCaptureFieldVisible(id, answers) {
  const conditions = {
    T04: 'T03',
    T05: 'T03',
    T06: 'T03',
    T07: 'T03',
    T09: 'T08',
    T10: 'T08',
    // Nivel y financiamiento del posgrado futuro: solo para quien quiere hacer un posgrado.
    X05: 'T08',
    X07: 'T08',
    T32: 'T31',
    T33: 'T31',
    T34: 'T31',
  }
  if (conditions[id] && answers[conditions[id]] !== true) return false
  if (id === 'cargos_otro_texto' && !answers.E09?.includes('otros_texto_de_otra_respuesta'))
    return false
  if (
    ['T15', 'T16', 'T17', 'T18', 'T19'].includes(id) &&
    answers.T14 !== 'emprendimiento_tiempo_completo'
  )
    return false
  if (id === 'T20' && !workers.includes(answers.T14)) return false
  // X03 repetía la situación laboral (T14), X04 el rubro (T36) y X06 el área de posgrado de interés (T09):
  // se pregunta una sola vez, con la pregunta original.
  if (id === 'X03' || id === 'X04' || id === 'X06') return false
  if (currentJob.includes(id) && answers.T14 !== 'organizacion') return false
  if (id === 'T37' && answers.T36 !== otherRubro) return false
  if (notWorking.includes(id) && answers.T14 !== 'sin_trabajo') return false
  return true
}
export function captureAnswers(fields, values) {
  const answers = Object.fromEntries(
    fields.map((f) => [
      f.id,
      values[f.id] === '' ||
      values[f.id] === undefined ||
      (Array.isArray(values[f.id]) && !values[f.id].length)
        ? null
        : values[f.id],
    ]),
  )
  const hidden = fields.filter((field) => !isCaptureFieldVisible(field.id, answers))
  for (const field of hidden) answers[field.id] = null
  if (answers.T36 === otherRubro) answers.T36 = null
  return answers
}
const byPrefix = (...prefixes) => (f) => prefixes.some((p) => f.id.startsWith(p))
const contactIds = ['T31', 'T32', 'T33', 'T34']
// El posgrado futuro va junto a las demás preguntas de posgrado, después de «¿estaría interesado?» (T08).
const futurePostgraduate = ['X05', 'X06', 'X07']
const captureStepsBySurvey = {
  titulados: [
    ['Trayectoria académica', (f) => f.id.startsWith('X') && !futurePostgraduate.includes(f.id)],
    ['Encuesta de titulados', (f) => (f.id.startsWith('T') && !contactIds.includes(f.id)) || futurePostgraduate.includes(f.id)],
    ['Contacto y confirmación', (f) => contactIds.includes(f.id)],
  ],
  empleadores: [
    ['Datos de la organización', (f) => (f.id.startsWith('E') && f.id !== 'E00' && f.id < 'E10') || f.id === 'cargos_otro_texto'],
    ['Necesidades y valoración', (f) => byPrefix('P', 'V')(f) || ['E10', 'E11', 'E12'].includes(f.id)],
    ['Contacto y confirmación', (f) => f.id === 'E00'],
  ],
}
export function captureSteps(surveyType, fields) {
  return (captureStepsBySurvey[surveyType] || captureStepsBySurvey.titulados).map(
    ([title, belongs]) => ({ title, fields: placeAfter(fields.filter(belongs), futurePostgraduate, 'T10').map(withOtherRubro) }),
  )
}
function withOtherRubro(field) {
  if (field.id !== 'T36' || !field.options) return field
  return { ...field, options: [...field.options, { code: otherRubro, label: 'Otro rubro' }] }
}
// Mueve las preguntas indicadas justo después de `anchor`, conservando el orden del catálogo.
function placeAfter(list, ids, anchor) {
  const at = list.findIndex((f) => f.id === anchor)
  if (at < 0) return list
  const moved = list.filter((f) => ids.includes(f.id))
  const rest = list.filter((f) => !ids.includes(f.id))
  rest.splice(rest.findIndex((f) => f.id === anchor) + 1, 0, ...moved)
  return rest
}
// Preserve the router's history entry while removing the private invitation fragment.
export function clearInvitationFragment(browserWindow = window) {
  const { history, location } = browserWindow
  history.replaceState(history.state, '', location.pathname + location.search)
}
