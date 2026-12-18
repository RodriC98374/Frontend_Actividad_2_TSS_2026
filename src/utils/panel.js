// Datos del Panel: cifras de los indicadores, embudo de trayectoria y gráficos clave.
// Todo sale de los mismos resultados que Indicadores y Resultados; no se calcula nada nuevo en el servidor.

// Cifras grandes del Panel: los indicadores que tienen una medida, en el orden de la lista ARCUSUR.
export function panelTiles(rows) {
  return rows.filter((r) => r.measure).map((r) => ({
    code: r.code,
    label: r.measure.label,
    value: r.value,
    target: r.target ?? null,
    compliance: r.compliance,
  }))
}

const sum = (data, codes) => (data?.items || []).filter((i) => codes.includes(String(i.code))).reduce((n, i) => n + i.count, 0)

// Embudo de trayectoria. Cada paso está dentro del anterior por la lógica del cuestionario:
// la pertinencia (T44) solo la responde quien trabaja en una organización.
export function trajectory(entries) {
  const byId = new Map(entries.map((e) => [e.field.id, e.result]))
  const work = byId.get('T14')
  if (!work?.denominator) return []
  const fit = byId.get('T44')
  const steps = [
    ['Respondieron su situación laboral', work.denominator],
    ['Trabajan', sum(work, ['organizacion', 'emprendimiento_tiempo_completo'])],
    ['En una organización', sum(work, ['organizacion'])],
    ['Con trabajo pertinente a la carrera', fit?.denominator ? sum(fit, ['de_acuerdo', 'totalmente_de_acuerdo']) : null],
  ].filter(([, count]) => count !== null)
  return steps.map(([label, count]) => ({ label, count, percentage: 100 * count / work.denominator }))
}

// Gráficos clave del Panel por encuesta: preguntas sueltas y un grupo de escalas que se leen juntas.
export const panelCharts = {
  titulados: { single: ['T14', 'T21', 'T47', 'T38', 'T36', 'T39', 'T03', 'T13'], scale: ['T23', 'T24', 'T44'], scaleTitle: '¿Cómo valoran la formación los titulados?' },
  empleadores: { single: ['E06', 'E05', 'E03', 'E07', 'E09', 'E08', 'E10', 'E11', 'E12'], scale: ['P02', 'P05', 'P06', 'P08', 'P09'], scaleTitle: '¿Cómo ven los empleadores a los titulados?' },
}

export function pickCharts(entries, survey) {
  const plan = panelCharts[survey]
  const byId = new Map(entries.filter((e) => e.kind === 'distribution' && e.result.denominator > 0).map((e) => [e.field.id, e]))
  return {
    single: plan.single.map((id) => byId.get(id)).filter(Boolean),
    scale: plan.scale.map((id) => byId.get(id)).filter(Boolean),
    scaleTitle: plan.scaleTitle,
  }
}
