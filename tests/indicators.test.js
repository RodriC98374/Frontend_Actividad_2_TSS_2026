import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { evaluateIndicators } from '../src/utils/indicators.js'

const entry = (id, denominator = 1) => ({ field: { id }, result: { denominator } })

test('cada indicador refleja cuánta evidencia tienen sus preguntas', () => {
  const rows = Object.fromEntries(evaluateIndicators([entry('X03'), entry('T08'), entry('P09'), entry('T22', 0)]).map((r) => [r.code, r]))
  // I3.3 ahora también pide sector, rubro, departamento, cargo y remuneración (catálogo v2).
  assert.equal(rows['I3.3'].state, 'parcial')
  assert.deepEqual(rows['I3.3'].missing, [['T38'], ['T36', 'X04'], ['T39'], ['T42'], ['T47']])
  assert.equal(rows['I3.8'].state, 'parcial')
  assert.deepEqual(rows['I3.8'].missing, [['T10'], ['T11']])
  assert.equal(rows['I3.15'].state, 'parcial')
  assert.equal(rows['I3.5'].state, 'sin_datos')
  // I3.14 ya no es manual: las herramientas escritas (E11) se clasifican en categorías.
  assert.equal(rows['I3.14'].state, 'sin_datos')
})

test('las preguntas solo del formulario web no dejan un indicador siempre parcial', () => {
  const rows = Object.fromEntries(evaluateIndicators([entry('T06')]).map((r) => [r.code, r]))
  assert.equal(rows['I3.10'].state, 'con_datos')
})

test('la evidencia complementaria se muestra pero no cambia el estado', () => {
  const rows = Object.fromEntries(evaluateIndicators([entry('E05'), entry('E06'), entry('E03')]).map((r) => [r.code, r]))
  assert.equal(rows['I3.11'].state, 'con_datos')
  assert.deepEqual(rows['I3.11'].entries.map((e) => e.field.id), ['E05', 'E06', 'E03'])
})

test('la medida de formación complementaria cuenta quienes respondieron sí', () => {
  const t03 = { field: { id: 'T03' }, result: { denominator: 184, items: [{ code: 'si', count: 119 }, { code: 'no', count: 65 }] } }
  const row = evaluateIndicators([t03]).find((r) => r.code === 'I3.7')
  assert.deepEqual([row.value.count, row.value.base, Math.round(row.value.percentage)], [119, 184, 65])
})

test('el informe incluye evidencia, faltantes y la recomendación escrita', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { default: Report } = await server.ssrLoadModule('/src/components/CommitteeReport.jsx')
    const rows = evaluateIndicators([{ field: { id: 'E05', label: 'Contratación' }, survey: 'empleadores', result: { denominator: 1, total_responses: 2, items: [{ code: 'si', label: 'Sí', count: 1, percentage: 100 }] } }])
    const html = renderToStaticMarkup(createElement(Report, { dataset: { name: 'Prueba' }, rows, totals: { titulados: 0, empleadores: 2 }, notes: { 'I3.11': 'Ampliar convenios' }, date: '15/12/2026' }))
    assert.match(html, /1 respuesta válida de 2/)
    assert.match(html, /Ampliar convenios/)
    assert.match(html, /Todavía sin respuestas sobre: intención de contratar/)
  } finally {
    await server.close()
  }
})

test('I3.4 no cuenta como éxito a quien ya trabajaba al titularse y lo muestra aparte', () => {
  const t21 = { field: { id: 'T21' }, result: { denominator: 134, items: [
    { code: 'ya_trabajaba_antes_de_titularse', count: 69 }, { code: 'menos_de_1_mes', count: 12 }, { code: 'entre_1_4_meses', count: 18 },
    { code: 'entre_4_8_meses', count: 12 }, { code: 'entre_8_12_meses', count: 16 }, { code: 'mas_de_12_meses', count: 7 }] } }
  const row = evaluateIndicators([t21]).find((r) => r.code === 'I3.4')
  assert.deepEqual([row.value.count, row.value.base, Math.round(row.value.percentage), row.value.aside.count], [30, 65, 46, 69])
})
