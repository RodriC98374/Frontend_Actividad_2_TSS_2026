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
  assert.deepEqual(rows['I3.3'].missing, [['T38'], ['T36'], ['T39'], ['T42'], ['T47']])
  assert.equal(rows['I3.8'].state, 'parcial')
  assert.deepEqual(rows['I3.8'].missing, [['T10']])
  assert.equal(rows['I3.15'].state, 'parcial')
  assert.equal(rows['I3.5'].state, 'sin_datos')
  assert.equal(rows['I3.14'].state, 'manual')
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
