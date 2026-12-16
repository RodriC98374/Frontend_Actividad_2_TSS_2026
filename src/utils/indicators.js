// Relación provisional entre los indicadores ARCUSUR I3.x y las preguntas de la web.
// Cada grupo es una parte del indicador; dentro del grupo las preguntas son alternativas.
export const indicators = [
  { code: 'I3.1', title: 'Perfil demográfico de titulados', groups: [['T01'], ['T02']] },
  { code: 'I3.2', title: 'Antigüedad y trayectoria profesional', groups: [['T12']], manual: 'El tiempo de desempleo (T13) no tiene una unidad confirmada.' },
  { code: 'I3.3', title: 'Situación ocupacional actual', groups: [['T14', 'X03']] },
  { code: 'I3.4', title: 'Tiempo hasta el primer empleo del área', groups: [['T21']] },
  { code: 'I3.5', title: 'Movilidad y rotación laboral', groups: [['T22']] },
  { code: 'I3.6', title: 'Caracterización de emprendimientos', groups: [['T15'], ['T16'], ['T18']] },
  { code: 'I3.7', title: 'Formación complementaria cursada', groups: [['T04'], ['T05']] },
  { code: 'I3.8', title: 'Intención y preferencia de posgrado', groups: [['T08'], ['T10']] },
  { code: 'I3.9', title: 'Áreas tecnológicas de demanda', groups: [['T09', 'X06']] },
  { code: 'I3.10', title: 'Financiamiento usado y previsto', groups: [['T06'], ['X07']] },
  { code: 'I3.11', title: 'Demanda laboral de empleadores', groups: [['E05'], ['E06']] },
  { code: 'I3.12', title: 'Cargos y niveles requeridos', groups: [['E09'], ['E07']] },
  { code: 'I3.13', title: 'Pertinencia curricular y asignaturas', groups: [['T23'], ['T24'], ['T27'], ['T29']] },
  { code: 'I3.14', title: 'Competencias técnicas y tendencias', groups: [], manual: 'E10 y E11 son texto libre: hay que leer y clasificar las respuestas.' },
  { code: 'I3.15', title: 'Competencias transversales, ética y valores', groups: [['P09']], manual: 'E12 es texto libre: hay que leer y clasificar las respuestas.' },
  { code: 'I3.16', title: 'Articulación con autoevaluación y plan estratégico', groups: [], manual: 'No se mide con las encuestas: lo redacta el equipo con su respaldo.' },
]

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
    const found = indicator.groups.flat().filter((id) => byId.has(id)).map((id) => byId.get(id))
    const state = !indicator.groups.length
      ? 'manual'
      : !covered.length
        ? 'sin_datos'
        : covered.length < indicator.groups.length || indicator.manual
          ? 'parcial'
          : 'con_datos'
    return { ...indicator, state, entries: found, missing: indicator.groups.filter((ids) => !covered.includes(ids)) }
  })
}
