import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestMapping, similarField, topicFor, populationFilter } from '../src/utils/workflow.js'
import { clearInvitationFragment, captureSteps, captureAnswers, isCaptureFieldRequired, rangeError } from '../src/utils/survey.js'

test('retirar el token de invitación conserva la entrada del enrutador y la consulta pública', () => {
  const routerState = {idx:2,key:'capture-route',usr:{from:'/estudios'}}
  const calls = []
  clearInvitationFragment({
    history: {state:routerState,replaceState(...args) {calls.push(args)}},
    location: {pathname:'/formulario',search:'?idioma=es',hash:'#token=synthetic-private-token'},
  })
  assert.deepEqual(calls, [[routerState,'','/formulario?idioma=es']])
  assert.equal(calls[0][0], routerState)
})

test('el reconocimiento no adivina columnas ambiguas ni duplica preguntas', () => {
  assert.deepEqual(suggestMapping([
    {column_index:0,field_candidates:['T03']},
    {column_index:1,field_candidates:['T08']},
    {column_index:2,field_candidates:['T08']},
    {column_index:3,field_candidates:['T01','T02']},
    {column_index:4,field_candidates:[]},
  ]), {0:'T03'})
})
test('los temas respetan los significados del catálogo y no crean filtros', () => {
  assert.equal(topicFor('T08'), 'education')
  assert.equal(topicFor('T14'), 'employment')
  assert.equal(topicFor('T17'), 'business')
  assert.equal(topicFor('X07'), 'education')
  assert.equal(topicFor('E04'), 'organization')
  assert.equal(topicFor('P01'), 'training')
  assert.equal(topicFor('V01'), 'connection')
})
test('la selección de población conserva años exactos y códigos sin filtros al ver todos', () => {
  assert.deepEqual(populationFilter({id:'X01',type:'number'}, '2024'), [{field_id:'X01',operator:'between',value:[2024,2024]}])
  assert.deepEqual(populationFilter({id:'T14',type:'category'}, 'sin_trabajo'), [{field_id:'T14',operator:'eq',value:'sin_trabajo'}])
  assert.deepEqual(populationFilter(undefined, ''), [])
  assert.throws(() => populationFilter({id:'X01',type:'number'}, 'foo'))
})

test('el formulario de empleadores reparte sus preguntas en tres pasos sin perder ninguna', () => {
  const ids = ['E00', 'E01', 'E09', 'E10', 'P01', 'V08', 'cargos_otro_texto']
  const steps = captureSteps('empleadores', ids.map((id) => ({ id })))
  assert.deepEqual(steps.map((s) => s.fields.map((f) => f.id)), [['E01', 'E09', 'cargos_otro_texto'], ['E10', 'P01', 'V08'], ['E00']])
})

test('«Otro cargo» solo se pide y se envía cuando se marca Otros', () => {
  const fields = [{ id: 'E09' }, { id: 'cargos_otro_texto' }]
  const sin = captureAnswers(fields, { E09: ['consultor_tecnologico'], cargos_otro_texto: 'x' })
  const con = captureAnswers(fields, { E09: ['otros_texto_de_otra_respuesta'], cargos_otro_texto: 'x' })
  assert.equal(sin.cargos_otro_texto, null)
  assert.equal(con.cargos_otro_texto, 'x')
})

test('sugiere la pregunta más parecida a un encabezado distinto', () => {
  const fields = [{ id: 'T14', label: '¿Cuál de las siguientes afirmaciones describe su situación laboral actual?' }, { id: 'T01', label: 'Edad' }]
  assert.equal(similarField('Situación laboral actual', fields)?.id, 'T14')
  assert.equal(similarField('Marca temporal', fields), null)
})

test('T12 admite de 0 a 50 años y T21 es obligatoria para quien trabaja en una organización', () => {
  const t12 = { id: 'T12', label: 'Años de vida profesional' }
  assert.equal(rangeError(t12, 50), null)
  assert.equal(rangeError(t12, null), null)
  assert.match(rangeError(t12, 80), /de 0 a 50/)
  assert.equal(isCaptureFieldRequired('T21', { T14: 'organizacion' }), true)
  assert.equal(isCaptureFieldRequired('T21', { T14: 'sin_trabajo' }), false)
  assert.equal(isCaptureFieldRequired('X01', {}, ['X01']), true)
})

test('T20 se oculta y se envía vacía si la persona no trabaja', () => {
  const fields = [{ id: 'T14' }, { id: 'T20' }]
  assert.equal(captureAnswers(fields, { T14: 'sin_trabajo', T20: true }).T20, null)
  assert.equal(captureAnswers(fields, { T14: 'organizacion', T20: true }).T20, true)
})
