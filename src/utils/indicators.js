// Relación provisional entre los indicadores ARCUSUR I3.x y las preguntas de la web.
// Cada grupo es una parte del indicador; dentro del grupo las preguntas son alternativas.
// «groups» son las partes obligatorias; «support» es evidencia complementaria que se muestra en el detalle
// pero no cambia el estado. Las preguntas que solo existen en el formulario de la web (X..) nunca son
// obligatorias: con datos importados de Excel no aparecen.
export const indicators = [
  { code: 'I3.1', title: 'Perfil demográfico de titulados', groups: [['T01'], ['T02']], support: ['X01'] },
  { code: 'I3.2', title: 'Antigüedad y trayectoria profesional', groups: [['T12'], ['T13']] },
  { code: 'I3.3', title: 'Situación ocupacional actual', groups: [['T14', 'X03'], ['T38'], ['T36', 'X04'], ['T39'], ['T42'], ['T47']], support: ['T40', 'T37'] },
  { code: 'I3.4', title: 'Tiempo hasta el primer empleo del área', groups: [['T21'], ['T20']], support: ['T48', 'T49'] },
  { code: 'I3.5', title: 'Movilidad y rotación laboral', groups: [['T22'], ['T45'], ['T46']] },
  { code: 'I3.6', title: 'Caracterización de emprendimientos', groups: [['T15'], ['T16'], ['T17'], ['T18'], ['T19']] },
  { code: 'I3.7', title: 'Formación complementaria cursada', groups: [['T03'], ['T04'], ['T05']] },
  { code: 'I3.8', title: 'Intención y preferencia de posgrado', groups: [['T08'], ['T10'], ['T11']], support: ['X05'] },
  { code: 'I3.9', title: 'Áreas tecnológicas de demanda', groups: [['T09', 'X06'], ['E10']], support: ['E04'] },
  { code: 'I3.10', title: 'Financiamiento usado y previsto', groups: [['T06']], support: ['X07'] },
  { code: 'I3.11', title: 'Demanda laboral de empleadores', groups: [['E05'], ['E06']], support: ['E03', 'E08', 'V07'] },
  { code: 'I3.12', title: 'Cargos y niveles requeridos', groups: [['E09'], ['E07']] },
  { code: 'I3.13', title: 'Pertinencia curricular y asignaturas', groups: [['T23'], ['T24'], ['T44'], ['T27'], ['T29']], support: ['T25', 'T26', 'P06', 'P05', 'P02', 'P04', 'P01'] },
  { code: 'I3.14', title: 'Competencias técnicas y tendencias', groups: [['E11']], support: ['E10'] },
  { code: 'I3.15', title: 'Competencias transversales, ética y valores', groups: [['P09'], ['E12']], support: ['P08'] },
  { code: 'I3.16', title: 'Articulación con autoevaluación y plan estratégico', groups: [['P10'], ['V08']], support: ['P03', 'P07', 'V05', 'V06', 'V01', 'V02', 'V03', 'V04'], manual: 'Las encuestas solo muestran si la carrera consulta a los empleadores; el plan estratégico y su respaldo los redacta el equipo.' },
]

const questionNames = {"E10": "nuevas áreas que piden los empleadores", "E11": "herramientas que piden los empleadores", "E12": "competencias que piden los empleadores", "T03": "si cursó formación complementaria", "T11": "opinión sobre el posgrado de la FCyT", "T20": "si es su primer empleo", "P10": "participación en la evaluación de la carrera", "V08": "consulta periódica a empleadores", "T36": "rubro de la organización", "T38": "sector público o privado", "T39": "departamento donde trabaja", "T42": "cargo actual", "T44": "pertinencia del puesto", "T45": "antigüedad en el trabajo", "T46": "medio por el que obtuvo el trabajo", "T47": "remuneración mensual", "T48": "razón de no trabajar en el área", "T01": "edad", "T02": "género", "T04": "nivel de posgrado cursado", "T05": "dónde lo cursó", "T06": "cómo lo financió", "T08": "interés en posgrado", "T09": "área de posgrado de interés", "T10": "institución preferida", "T12": "años de vida profesional", "T13": "tiempo sin empleo", "T14": "situación laboral", "T15": "origen del emprendimiento", "T16": "qué produce el emprendimiento", "T17": "financiamiento externo del negocio", "T18": "satisfacción con el negocio", "T19": "importancia de la formación para emprender", "T21": "tiempo hasta el primer empleo", "T22": "cantidad de empleos", "T23": "satisfacción con la formación", "T24": "concordancia con el trabajo", "T27": "asignaturas útiles", "T29": "asignaturas poco útiles", "X03": "situación laboral", "X06": "área de interés", "X07": "financiamiento previsto", "E05": "contratación en los últimos 5 años", "E06": "intención de contratar", "E07": "nivel de formación que piden", "E09": "cargos que ocupan", "P09": "valores y actitudes"}
export const missingText = (missing) => [...new Set(missing.map((ids) => questionNames[ids[0]] || ids[0]))].join(', ')

// Medida de los indicadores que tienen una cifra clara; el equipo fija la meta y se compara con ella.
// Sin meta no se dice «cumple»: no se inventan umbrales.
export const indicatorMeasures = {
  'I3.3': { id: 'T14', codes: ['organizacion', 'emprendimiento_tiempo_completo'], label: 'Titulados que trabajan' },
  // Quien ya trabajaba al titularse no buscó empleo: se cuenta aparte y no entra en la base.
  'I3.4': { id: 'T21', codes: ['menos_de_1_mes', 'entre_1_4_meses'], exclude: ['ya_trabajaba_antes_de_titularse'], aside: 'Ya trabajaban al titularse', label: 'Empleo del área en menos de 4 meses tras titularse' },
  'I3.11': { id: 'E06', codes: ['si_existe_una_alta_probabilidad_de_contratacion', 'si_dependiendo_del_crecimiento_o_nuevos_proyectos_de_la_organizacion'], label: 'Organizaciones que piensan contratar' },
  'I3.7': { id: 'T03', codes: ['si'], label: 'Titulados con formación complementaria' },
  'I3.8': { id: 'T08', codes: ['si'], label: 'Interesados en un posgrado' },
  'I3.13': { id: 'T44', codes: ['de_acuerdo', 'totalmente_de_acuerdo'], label: 'Trabajo pertinente a la formación' },
  'I3.15': { id: 'P09', codes: ['totalmente_de_acuerdo', 'parcialmente_de_acuerdo'], label: 'Empleadores que ven valores y ética' },
  'I3.16': { id: 'V08', codes: ['totalmente_de_acuerdo', 'parcialmente_de_acuerdo'], label: 'Empleadores consultados por la carrera' },
}

export const complianceStates = { cumple: 'Cumple la meta', no_cumple: 'No cumple la meta', sin_meta: 'Sin meta', sin_medida: 'Sin datos para medir' }

// Estado frente a la meta: solo si hay medida y meta (en porcentaje).
export function compliance(row, target) {
  if (!row.measure) return null
  if (target === null || target === undefined || target === '') return 'sin_meta'
  if (!row.value) return 'sin_medida'
  return row.value.percentage >= Number(target) ? 'cumple' : 'no_cumple'
}

export const indicatorStates = {
  con_datos: 'Con datos',
  parcial: 'Parcial',
  sin_datos: 'Sin datos',
  manual: 'Revisión manual',
}

export function evaluateIndicators(entries) {
  const byId = new Map(entries.filter((e) => e.result.denominator > 0).map((e) => [e.field.id, e]))
  return indicators.map((indicator) => {
    const covered = indicator.groups.filter((ids) => ids.some((id) => byId.has(id)))
    const found = [...indicator.groups.flat(), ...(indicator.support || [])].filter((id) => byId.has(id)).map((id) => byId.get(id))
    const state = !indicator.groups.length
      ? 'manual'
      : !covered.length
        ? 'sin_datos'
        : covered.length < indicator.groups.length || indicator.manual
          ? 'parcial'
          : 'con_datos'
    const measure = indicatorMeasures[indicator.code] || null
    const data = measure && byId.get(measure.id)?.result
    const sumOf = (codes) => data?.items?.filter((i) => codes.includes(String(i.code))).reduce((n, i) => n + i.count, 0) ?? 0
    const count = sumOf(measure?.codes || [])
    const excluded = sumOf(measure?.exclude || [])
    const base = (data?.denominator || 0) - excluded
    const value = base > 0 ? { count, base, percentage: 100 * count / base, ...(measure.aside ? { aside: { label: measure.aside, count: excluded } } : {}) } : null
    return { ...indicator, state, entries: found, missing: indicator.groups.filter((ids) => !covered.includes(ids)), measure, value }
  })
}
