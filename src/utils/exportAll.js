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

// Completitud por pregunta: respuestas válidas sobre las personas a quienes correspondía responder.
// No cuentan quienes la saltaron por la lógica del cuestionario (indeterminada, no aplica) ni las columnas ausentes del archivo.
export function completeness(results) {
  return results.map(({ field, result }) => {
    const states = result.states || {}
    const valid = states.respondida || 0
    const blank = states.sin_respuesta || 0
    const invalid = states.invalida || 0
    const applicable = valid + blank + invalid
    return {
      id: field.id,
      label: field.label,
      valid,
      blank,
      invalid,
      skipped: (states.indeterminada || 0) + (states.no_aplica || 0),
      applicable,
      percentage: applicable ? Math.round((1000 * valid) / applicable) / 10 : null,
    }
  })
}

export function completenessCsv(survey, rows) {
  const out = [['Encuesta', 'Código', 'Pregunta', 'Válidas', 'Sin respuesta', 'Inválidas', 'Saltadas por el cuestionario', 'Debían responder', 'Completitud (%)']]
  for (const r of rows) out.push([surveyLabels[survey], r.id, r.label, r.valid, r.blank, r.invalid, r.skipped, r.applicable, r.percentage ?? ''])
  return `﻿${out.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`
}
