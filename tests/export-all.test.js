import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

test('la descarga completa incluye cada pregunta y no permite fórmulas', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { resultsCsv } = await server.ssrLoadModule('/src/utils/exportAll.js')
    const csv = resultsCsv([{ survey: 'empleadores', results: [
      { field: { label: '=1+1' }, result: { denominator: 3, total_responses: 4, items: [{ label: 'Sí; "quizá"', count: 2, percentage: 66.67 }] } },
      { field: { label: 'Años' }, result: { denominator: 1, total_responses: 4, mean: 2, min: 2, max: 2 } },
    ] }])
    const lines = csv.trim().split('\r\n')
    assert.equal(lines.length, 5)
    assert.equal(lines[1], `"Empleadores";"'=1+1";"Sí; ""quizá""";2;66,67;3;4`)
    assert.match(lines[2], /Promedio: 2/)
  } finally {
    await server.close()
  }
})
