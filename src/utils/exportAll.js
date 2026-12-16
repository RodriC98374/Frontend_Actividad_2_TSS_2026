import { surveyLabels } from './format.js'

// Excel en español separa con punto y coma. El apóstrofo evita que un texto se ejecute como fórmula.
function cell(value) {
  if (typeof value === 'number') return String(value).replace('.', ',')
  const text = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export function resultsCsv(surveys) {
  const rows = [['Encuesta', 'Pregunta', 'Respuesta', 'Personas', 'Porcentaje', 'Respuestas válidas', 'Total de participantes']]
  for (const { survey, results } of surveys)
    for (const { field, result } of results) {
      const base = [surveyLabels[survey], field.label]
      const totals = [result.denominator, result.total_responses]
      if (result.items)
        for (const item of result.items) rows.push([...base, item.label, item.count, item.percentage ?? '', ...totals])
      else
        for (const [title, key] of [['Promedio', 'mean'], ['Mínimo', 'min'], ['Máximo', 'max']])
          rows.push([...base, `${title}: ${result[key] ?? '—'}`, '', '', ...totals])
    }
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`
}

export function downloadCsv(content, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
