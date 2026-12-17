import test from 'node:test'
import assert from 'node:assert/strict'
import { panelTiles, pickCharts, trajectory } from '../src/utils/panel.js'

const dist = (id, denominator, items, type = 'category') => ({ field: { id, type }, kind: 'distribution', result: { denominator, items } })

test('el embudo de trayectoria va de quienes respondieron a quienes tienen trabajo pertinente', () => {
  const steps = trajectory([
    dist('T14', 184, [{ code: 'organizacion', count: 139 }, { code: 'sin_trabajo', count: 28 }, { code: 'emprendimiento_tiempo_completo', count: 17 }]),
    dist('T44', 139, [{ code: 'de_acuerdo', count: 60 }, { code: 'totalmente_de_acuerdo', count: 50 }, { code: 'en_desacuerdo', count: 29 }], 'scale'),
  ])
  assert.deepEqual(steps.map((s) => s.count), [184, 156, 139, 110])
  assert.equal(Math.round(steps[3].percentage), 60)
  assert.deepEqual(trajectory([]), [])
})

test('sin respuestas de pertinencia el embudo termina en organización', () => {
  const steps = trajectory([dist('T14', 10, [{ code: 'organizacion', count: 5 }])])
  assert.equal(steps.length, 3)
})

test('los gráficos clave solo incluyen preguntas con respuestas válidas', () => {
  const charts = pickCharts([dist('E06', 80, [{ code: 'si', count: 80 }]), dist('E05', 0, [])], 'empleadores')
  assert.deepEqual(charts.single.map((e) => e.field.id), ['E06'])
})

test('las cifras del panel son los indicadores con medida', () => {
  const tiles = panelTiles([{ code: 'I3.1', measure: null }, { code: 'I3.3', measure: { label: 'Trabajan' }, value: null, target: 70, compliance: 'sin_medida' }])
  assert.deepEqual(tiles.map((t) => [t.code, t.target]), [['I3.3', 70]])
})
