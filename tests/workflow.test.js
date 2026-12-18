import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestMapping, similarField, topicFor, populationFilter, guessDelimiter } from '../src/utils/workflow.js'
import { clearInvitationFragment, captureSteps, captureAnswers, consistencyError, isCaptureFieldRequired, rangeError } from '../src/utils/survey.js'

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
test('el separador se sugiere solo cuando los ejemplos lo muestran', () => {
  assert.equal(guessDelimiter(['Base de Datos;Redes;', 'T.I.S.;']), ';')
  assert.equal(guessDelimiter(['Técnico (desarrollo, redes), Analista (sistemas, datos)', 'Consultor tecnológico']), ',')
  assert.equal(guessDelimiter(['Técnico (desarrollo, redes)']), '')
  assert.equal(guessDelimiter([]), '')
})
test('las columnas propias de Forms quedan fuera sin preguntar, salvo que coincidan con una pregunta', () => {
  assert.deepEqual(suggestMapping([
    {column_index:0,header:'Id',field_candidates:[]},
    {column_index:1,header:'Hora de finalización',field_candidates:[]},
    {column_index:2,header:'Puntos: Género:',field_candidates:[]},
    {column_index:3,header:'Comentarios: Edad que tiene actualmente:',field_candidates:[]},
    {column_index:4,header:'Correo electrónico',field_candidates:['E00']},
    {column_index:5,header:'Año de egreso aproximado',field_candidates:[]},
  ]), {0:'ignore',1:'ignore',2:'ignore',3:'ignore',4:'E00'})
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
  assert.equal(isCaptureFieldRequired('X04', { T14: 'organizacion' }), false)
})
test('el trabajo actual se pregunta a quien trabaja en una organización y las razones a quien no trabaja', () => {
  const fields = ['T14', 'T36', 'T47', 'T48', 'T49', 'X03', 'X04'].map((id) => ({ id }))
  const org = captureAnswers(fields, { T14: 'organizacion', T36: 'banca', T47: 'mas_de_bs_10_000', T48: 'otro', T49: true, X03: 'empleado', X04: 'salud' })
  assert.deepEqual([org.T36, org.T47, org.T48, org.T49, org.X03, org.X04], ['banca', 'mas_de_bs_10_000', null, null, null, null])
  const none = captureAnswers(fields, { T14: 'sin_trabajo', T36: 'banca', T48: 'otro', T49: false })
  assert.deepEqual([none.T36, none.T48, none.T49], [null, 'otro', false])
})

test('T20 se oculta y se envía vacía si la persona no trabaja', () => {
  const fields = [{ id: 'T14' }, { id: 'T20' }]
  assert.equal(captureAnswers(fields, { T14: 'sin_trabajo', T20: true }).T20, null)
  assert.equal(captureAnswers(fields, { T14: 'organizacion', T20: true }).T20, true)
})

test('el posgrado futuro (X05, X07) va después de T10 y solo se pregunta a quien quiere hacer un posgrado', () => {
  const ids = ['T01', 'T08', 'T09', 'T10', 'T11', 'T31', 'X01', 'X02', 'X05', 'X06', 'X07']
  const steps = captureSteps('titulados', ids.map((id) => ({ id })))
  assert.deepEqual(steps[0].fields.map((f) => f.id), ['X01', 'X02'])
  assert.deepEqual(steps[1].fields.map((f) => f.id), ['T01', 'T08', 'T09', 'T10', 'X05', 'X06', 'X07', 'T11'])
  const fields = ['T08', 'T09', 'X05', 'X06', 'X07'].map((id) => ({ id }))
  const no = captureAnswers(fields, { T08: false, X05: 'maestria', X07: ['beca'] })
  assert.deepEqual([no.X05, no.X07], [null, null])
  const yes = captureAnswers(fields, { T08: true, T09: 'ia', X05: 'maestria', X06: 'ia', X07: ['beca'] })
  // X06 repetía T09: se pregunta una sola vez.
  assert.deepEqual([yes.T09, yes.X05, yes.X06, yes.X07], ['ia', 'maestria', null, ['beca']])
  assert.equal(isCaptureFieldRequired('X05', { T08: false }, ['X01']), false)
})

test('«Otro rubro» se agrega a T36 y solo entonces se pregunta T37; al enviar, T36 va vacío', () => {
  const steps = captureSteps('titulados', [{ id: 'T14' }, { id: 'T36', options: [{ code: 'banca', label: 'Banca' }] }, { id: 'T37', options: [] }])
  assert.deepEqual(steps[1].fields.find((f) => f.id === 'T36').options.map((o) => o.code), ['banca', 'otro_rubro'])
  const fields = ['T14', 'T36', 'T37'].map((id) => ({ id }))
  const listed = captureAnswers(fields, { T14: 'organizacion', T36: 'banca', T37: 'sector_publico' })
  assert.deepEqual([listed.T36, listed.T37], ['banca', null])
  const other = captureAnswers(fields, { T14: 'organizacion', T36: 'otro_rubro', T37: 'sector_publico' })
  assert.deepEqual([other.T36, other.T37], [null, 'sector_publico'])
})

test('«primer empleo» con más de un empleo desde la titulación se marca en el formulario', () => {
  assert.match(consistencyError({ T20: true, T22: '2' }), /primer empleo/)
  assert.equal(consistencyError({ T20: true, T22: '1' }), null)
  assert.equal(consistencyError({ T20: false, T22: 'mas_de_3' }), null)
})
