import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateIndicators } from '../src/utils/indicators.js'

const entry = (id, denominator = 1) => ({ field: { id }, result: { denominator } })

test('cada indicador refleja cuánta evidencia tienen sus preguntas', () => {
  const rows = Object.fromEntries(evaluateIndicators([entry('X03'), entry('T08'), entry('P09'), entry('T22', 0)]).map((r) => [r.code, r]))
  assert.equal(rows['I3.3'].state, 'con_datos')
  assert.equal(rows['I3.8'].state, 'parcial')
  assert.deepEqual(rows['I3.8'].missing, [['T10']])
  assert.equal(rows['I3.15'].state, 'parcial')
  assert.equal(rows['I3.5'].state, 'sin_datos')
  assert.equal(rows['I3.14'].state, 'manual')
})
