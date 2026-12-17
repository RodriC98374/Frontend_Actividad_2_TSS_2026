export function chartColor(code, index = 0) {
  // Escalas de acuerdo: tonos fríos para acuerdo y cálidos para desacuerdo.
  const semantic = {si:0, no:3, totalmente_de_acuerdo:0, de_acuerdo:1, parcialmente_de_acuerdo:1, en_desacuerdo:4, totalmente_desacuerdo:3, totalmente_en_desacuerdo:3, no_sabe:5}
  return `var(--chart-${(semantic[String(code)] ?? index % 8) + 1})`
}

export const chartLabels = {bars:'Barras ordenadas', columns:'Columnas', pie:'Torta', stacked:'Barra al 100 %'}

export function chartOptions(entry) {
  const options = ['bars', 'columns']
  if (!entry.result.multiple_selection) options.push('stacked')
  if (!entry.result.multiple_selection && entry.result.items.length <= 5) options.push('pie')
  return options
}

// Un gráfico por tipo de pregunta: sí/no en torta, escalas en barra al 100 %,
// rangos (edad, años) en columnas que conservan su orden, y categorías en barras ordenadas.
export function defaultChart(entry) {
  const type = entry.field.type
  if (type === 'boolean') return 'pie'
  if (type === 'scale' && !entry.result.multiple_selection) return 'stacked'
  if (type === 'range') return 'columns'
  return 'bars'
}

// Las escalas y los rangos tienen un orden propio; las demás opciones se ordenan de mayor a menor.
// Las opciones que nadie eligió se resumen aparte, salvo donde el hueco forma parte de la forma.
export function chartItems(items, fieldType) {
  const ordered = fieldType === 'scale' || fieldType === 'range'
  if (ordered) return {shown: items, empty: []}
  const shown = items.filter(o => o.count > 0).sort((a, b) => b.count - a.count)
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
