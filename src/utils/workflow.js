export const topics = {
  all: 'Todos los temas', profile: 'Perfil de participantes', education: 'Formación y posgrado',
  employment: 'Empleo', business: 'Emprendimiento', training: 'Evaluación de la formación',
  organization: 'Perfil de organizaciones', hiring: 'Contratación y demanda', market: 'Necesidades del mercado', connection: 'Vinculación', other: 'Otros resultados',
}
export function topicFor(id) {
  if (/^P\d/.test(id)) return 'training'
  if (/^V\d/.test(id) || id === 'T31') return 'connection'
  if (/^E0[5-9]$/.test(id)) return 'hiring'
  if (/^E1[0-2]$/.test(id)) return 'market'
  if (/^E\d/.test(id)) return 'organization'
  if (['T01', 'T02', 'X01', 'X02'].includes(id)) return 'profile'
  if (['X03', 'X04'].includes(id)) return 'employment'
  if (['X05', 'X06', 'X07'].includes(id)) return 'education'
  const n = /^T\d+$/.test(id) ? Number(id.slice(1)) : -1
  if (n >= 3 && n <= 11) return 'education'
  if ((n >= 12 && n <= 14) || (n >= 20 && n <= 22) || (n >= 35 && n <= 49)) return 'employment'
  if (n >= 15 && n <= 19) return 'business'
  if (n >= 23 && n <= 30) return 'training'
  return 'other'
}

const plain = text => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const formsMetadata = new Set(['id', 'hora de inicio', 'hora de finalizacion', 'hora de la ultima modificacion', 'correo electronico', 'nombre', 'marca temporal', 'total de puntos', 'comentarios del cuestionario', 'start time', 'completion time', 'last modified time', 'email', 'name', 'timestamp', 'total points', 'quiz feedback'])

// Columnas que Microsoft o Google Forms agregan y que no son preguntas: Id, horas, «Puntos: …», «Comentarios: …».
export function isFormsMetadata(header) {
  const h = plain(header)
  return formsMetadata.has(h) || /^(puntos|comentarios|points|feedback)\s*:/.test(h)
}

// Separador evidente en los ejemplos: «;» (Microsoft Forms) o «,» fuera de paréntesis (Google Forms).
export function guessDelimiter(samples) {
  const texts = (samples || []).map(String).filter(Boolean)
  if (!texts.length) return ''
  if (texts.some(t => t.includes(';'))) return ';'
  const outside = t => t.replace(/\([^)]*\)?/g, '')
  if (texts.some(t => outside(t).includes(','))) return ','
  if (texts.some(t => t.includes('|'))) return '|'
  return ''
}

// Never infer a scalar mapping when two columns claim the same question.
// Las columnas sin pregunta que son datos del formulario quedan como «No analizar» (se pueden corregir).
export function suggestMapping(columns) {
  const counts = new Map()
  for (const c of columns) if (c.field_candidates.length === 1)
    counts.set(c.field_candidates[0], (counts.get(c.field_candidates[0]) || 0) + 1)
  return Object.fromEntries(columns.flatMap(c => {
    if (c.field_candidates.length === 1 && counts.get(c.field_candidates[0]) === 1) return [[c.column_index, c.field_candidates[0]]]
    if (!c.field_candidates.length && isFormsMetadata(c.header)) return [[c.column_index, 'ignore']]
    return []
  }))
}

export function populationFilter(field, value) {
  if (!field || value === '') return []
  if (field.type === 'number') {
    const n = Number(value)
    if (!Number.isFinite(n)) throw new Error('Escribe un año válido.')
    return [{ field_id: field.id, operator: 'between', value: [n, n] }]
  }
  return [{ field_id: field.id, operator: 'eq', value: field.type === 'boolean' ? value === 'true' : value }]
}

const words = text => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3)

// Sugerencia para un encabezado que no coincide exactamente: la pregunta con más palabras en común.
export function similarField(header, fields) {
  const own = new Set(words(header))
  if (!own.size) return null
  let best = null
  for (const field of fields) {
    const theirs = [...new Set(words(field.label))]
    if (!theirs.length) continue
    const shared = theirs.filter(w => own.has(w)).length
    const score = shared / Math.min(theirs.length, own.size)
    if (shared >= 2 && score >= 0.5 && (!best || score > best.score)) best = {id:field.id, label:field.label, score}
  }
  return best
}
