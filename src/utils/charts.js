// Escalas de acuerdo: azul para acuerdo y rojo para desacuerdo (fuerte en los extremos, claro al centro);
// gris para «No sabe». Paleta validada con la guía de gráficos (cada lado: un tono, claridad en orden).
// Lo positivo de cada pregunta va en azul y lo negativo en rojo, en todos los gráficos y cruces.
const semantic = {si:0, no:3, totalmente_de_acuerdo:0, de_acuerdo:1, parcialmente_de_acuerdo:1, en_desacuerdo:4, totalmente_desacuerdo:3, totalmente_en_desacuerdo:3, no_sabe:5,
  organizacion:0, emprendimiento_tiempo_completo:1, sin_trabajo:3,
  si_existe_una_alta_probabilidad_de_contratacion:0, si_dependiendo_del_crecimiento_o_nuevos_proyectos_de_la_organizacion:1, no_se_tiene_prevista_la_contratacion_actualmente:3, no_requiere_profesionales_del_area_de_sistemas:3}
// Opciones sin significado positivo o negativo (tamaño, nivel, sector…): colores neutros, nunca rojo,
// porque en todo el sistema el rojo significa «no» o «desacuerdo». Paleta validada (daltonismo y contraste).
const neutralCount = 5
export function chartColor(code, index = 0) {
  const s = semantic[String(code)]
  return s !== undefined ? `var(--chart-${s + 1})` : `var(--cat-${(index % neutralCount) + 1})`
}
// Texto dentro de un relleno: casi negro sobre los tonos claros, blanco sobre los fuertes.
export function chartInk(code, index = 0) {
  const s = semantic[String(code)]
  if (s !== undefined) return [1, 4, 5].includes(s) ? 'var(--text)' : '#fff'
  return [1, 4].includes(index % neutralCount) ? 'var(--text)' : '#fff'
}

// Divide una escala de acuerdo en desacuerdo (del extremo al centro), acuerdo (del centro al extremo) y neutras.
// Devuelve null si la escala no es de acuerdo/desacuerdo (por ejemplo, satisfacción o importancia).
export function agreementSides(items) {
  const neg = items.filter(o => String(o.code).includes('desacuerdo'))
  const pos = items.filter(o => !String(o.code).includes('desacuerdo') && String(o.code).includes('acuerdo'))
  if (!neg.length || !pos.length) return null
  const strong = o => String(o.code).startsWith('totalmente')
  return {
    neg: [...neg.filter(strong), ...neg.filter(o => !strong(o))],
    pos: [...pos.filter(o => !strong(o)), ...pos.filter(strong)],
    neutral: items.filter(o => !neg.includes(o) && !pos.includes(o)),
  }
}

// Nombre corto de las opciones muy largas para la leyenda del gráfico; la tabla conserva el texto completo.
const shortOptions = {
  organizacion: 'Trabaja en una organización', sin_trabajo: 'Sin trabajo', emprendimiento_tiempo_completo: 'Emprendimiento propio',
  si_existe_una_alta_probabilidad_de_contratacion: 'Alta probabilidad', si_dependiendo_del_crecimiento_o_nuevos_proyectos_de_la_organizacion: 'Según su crecimiento', no_se_tiene_prevista_la_contratacion_actualmente: 'No está prevista', no_requiere_profesionales_del_area_de_sistemas: 'No requiere de Sistemas',
  ya_trabajaba_antes_de_titularse: 'Ya trabajaba al titularse',
}
export const optionLabel = o => shortOptions[String(o.code)] || o.label
// Porcentaje entero en los gráficos (la tabla de datos mantiene los decimales).
export const roundPct = value => value == null ? '—' : `${Math.round(value)} %`

export const chartLabels = {diverging:'Centrado (desacuerdo / acuerdo)', bars:'Barras ordenadas', columns:'Columnas', pie:'Torta', stacked:'Barra al 100 %'}

export function chartOptions(entry) {
  const options = agreementSides(entry.result.items || []) && !entry.result.multiple_selection ? ['diverging', 'bars', 'columns'] : ['bars', 'columns']
  if (!entry.result.multiple_selection) options.push('stacked')
  if (!entry.result.multiple_selection && entry.result.items.length <= 5) options.push('pie')
  return options
}

// Un gráfico por tipo de pregunta: sí/no y opción única con pocas respuestas en torta, escalas en barra
// al 100 % (centrada si es de acuerdo), rangos (edad, años) en columnas que conservan su orden,
// y las categorías largas o de varias respuestas en barras ordenadas.
export function defaultChart(entry) {
  const type = entry.field.type
  if (type === 'boolean') return 'pie'
  if (type === 'category' && !entry.result.multiple_selection && (entry.result.items || []).filter(o => o.count > 0).length <= 4) return 'pie'
  if (type === 'scale' && !entry.result.multiple_selection) return agreementSides(entry.result.items || []) ? 'diverging' : 'stacked'
  if (type === 'range' || type === 'number') return 'columns'
  return 'bars'
}

// Las escalas y los rangos tienen un orden propio; las demás opciones se ordenan de mayor a menor.
// Las opciones que nadie eligió se resumen aparte, salvo donde el hueco forma parte de la forma.
export function chartItems(items, fieldType) {
  const ordered = fieldType === 'scale' || fieldType === 'range' || fieldType === 'number'
  if (ordered) return {shown: items, empty: []}
  // «Sin clasificar» (respuestas escritas) va siempre al final, aunque sea grande.
  const shown = items.filter(o => o.count > 0).sort((a, b) => (a.code === 'sin_clasificar') - (b.code === 'sin_clasificar') || b.count - a.count)
  return {shown, empty: items.filter(o => !o.count)}
}

export function scaleGroups(entries) {
  const groups = new Map()
  for (const entry of entries) {
    if (entry.field.type !== 'scale' || entry.kind !== 'distribution' || entry.result.multiple_selection) continue
    const signature = JSON.stringify(entry.result.items.map(o => [o.code,o.label]))
    if (!groups.has(signature)) groups.set(signature, [])
    groups.get(signature).push(entry)
  }
  return [...groups.values()].filter(group => group.length > 1)
}

// Cifras clave para decidir: porcentaje, cuántas personas y sobre qué base, con una frase de lectura.
// La base es la de la propia pregunta (solo quien debía responderla y respondió algo válido).
const keyDefinitions = {
  titulados: [
    ['T14', 'Trabajan', ['organizacion', 'emprendimiento_tiempo_completo'], 'Titulados que trabajan en una organización o en su propio emprendimiento.'],
    ['T44', 'Trabajo pertinente a la carrera', ['de_acuerdo', 'totalmente_de_acuerdo'], 'Quienes trabajan en una organización y dicen que sus labores corresponden a su formación.'],
    ['T21', 'Empleo en menos de 4 meses tras titularse', ['menos_de_1_mes', 'entre_1_4_meses'], 'De quienes buscaron trabajo después de titularse.', ['ya_trabajaba_antes_de_titularse'], 'Ya trabajaban al titularse'],
    ['T47', 'Ganan más de Bs. 5.000', ['entre_bs_5_001_bs_7_000', 'entre_bs_7_001_bs_10_000', 'mas_de_bs_10_000'], 'Remuneración mensual de quienes trabajan en una organización.'],
  ],
  empleadores: [
    ['E05', 'Contrataron titulados', ['si'], 'Organizaciones que contrataron ingenieros de la carrera en los últimos 5 años.'],
    ['E06', 'Piensan contratar', ['si_existe_una_alta_probabilidad_de_contratacion', 'si_dependiendo_del_crecimiento_o_nuevos_proyectos_de_la_organizacion'], 'Con alta probabilidad o según su crecimiento.'],
    ['E06', 'Alta probabilidad de contratar', ['si_existe_una_alta_probabilidad_de_contratacion'], 'Organizaciones que contratarían con seguridad.'],
  ],
}
export function keyFigures(entries, survey) {
  return (keyDefinitions[survey] || []).flatMap(([id, title, codes, reading, exclude = [], asideLabel]) => {
    const data = entries.find(e => e.field.id === id)?.result
    if (!data?.denominator || !data.items) return []
    const sumOf = list => data.items.filter(i => list.includes(String(i.code))).reduce((sum, i) => sum + i.count, 0)
    const count = sumOf(codes)
    const excluded = sumOf(exclude)
    const base = data.denominator - excluded
    if (base <= 0) return []
    return [{id, title, count, base, percentage: 100 * count / base, reading: asideLabel ? `${reading} ${asideLabel}: ${excluded}.` : reading}]
  })
}

export function headlineMetrics(entries) {
  const definitions = [
    ['E05','Organizaciones que contrataron',['si']],
    ['E06','Alta probabilidad de contratar',['si_existe_una_alta_probabilidad_de_contratacion']],
    ['T03','Participantes con posgrado',['si']],
  ]
  return definitions.flatMap(([id,title,codes]) => {
    const data = entries.find(e => e.field.id === id)?.result
    if (!data?.denominator) return []
    const count = data.items.filter(i => codes.includes(String(i.code))).reduce((sum,i) => sum + i.count, 0)
    return [{id,title,count,base:data.denominator,percentage:100*count/data.denominator}]
  }).slice(0,2)
}
