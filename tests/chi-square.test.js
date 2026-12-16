import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('chi cuadrado solo afirma asociación cuando los datos alcanzan', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { ChiSquareSummary } = await server.ssrLoadModule('/src/components/ResultCharts.jsx')
    const html = (value) => renderToStaticMarkup(createElement(ChiSquareSummary, { test: value }))
    const base = { statistic: 6.667, degrees_of_freedom: 1, p_value: 0.0098, cramers_v: 0.333, reliable: true }
    assert.match(html(base), /Hay indicios de asociación/)
    assert.match(html({ ...base, p_value: 0.4 }), /No hay evidencia de asociación/)
    assert.match(html({ ...base, reliable: false }), /Datos insuficientes/)
    assert.match(html(null), /No se puede calcular/)
    assert.equal(html(undefined), '')
    assert.match(html({ ...base, p_value: 0.0073 }), /p = 0,007/)
  } finally {
    await server.close()
  }
})
