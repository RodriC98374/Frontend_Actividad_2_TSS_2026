import test from 'node:test'
import assert from 'node:assert/strict'
import { chartOptions, chartItems, defaultChart, scaleGroups, headlineMetrics, keyFigures, agreementSides } from '../src/utils/charts.js'

const entry = (id, items, type='scale') => ({field:{id,type},kind:'distribution',result:{denominator:10,items}})
test('una selección múltiple nunca se ofrece como torta', () => {
  const e = entry('E09',[{code:'a',label:'A'},{code:'b',label:'B'}],'multiselect')
  e.result.multiple_selection = true
  assert.deepEqual(chartOptions(e),['bars','columns'])
  assert.equal(defaultChart(e),'bars')
  e.result.multiple_selection = false
  assert.ok(chartOptions(e).includes('pie'))
})
test('solo agrupa preguntas con idénticas opciones y significado de escala', () => {
  const yes = [{code:'si',label:'Sí'},{code:'no',label:'No'}]
  const one=entry('P01',yes),two=entry('P02',yes),other=entry('P03',[{code:'si',label:'Otra escala'}])
  assert.deepEqual(scaleGroups([one,two,other,entry('E05',yes,'boolean')]),[[one,two]])
  assert.equal(one.result.denominator,10)
})
test('indicadores usan respuestas válidas y no convierten falta de datos en cero', () => {
  const contracted=entry('E05',[{code:'si',count:3},{code:'no',count:7}],'boolean')
  assert.deepEqual(headlineMetrics([contracted]),[{id:'E05',title:'Organizaciones que contrataron',count:3,base:10,percentage:30}])
  contracted.result.denominator=0
  assert.deepEqual(headlineMetrics([contracted]),[])
})

test('el gráfico por defecto depende del tipo de pregunta', () => {
  const r = {items:[{code:'a',count:1}]}
  assert.equal(defaultChart({field:{type:'boolean'},result:r}),'pie')
  assert.equal(defaultChart({field:{type:'scale'},result:r}),'stacked')
  assert.equal(defaultChart({field:{type:'range'},result:r}),'columns')
  assert.equal(defaultChart({field:{type:'category'},result:r}),'pie')
  const many = {items:'abcdef'.split('').map(code => ({code,count:1}))}
  assert.equal(defaultChart({field:{type:'category'},result:many}),'bars')
  assert.equal(defaultChart({field:{type:'category'},result:{...r,multiple_selection:true}}),'bars')
})
test('categorías ordenadas de mayor a menor; escalas y rangos conservan su orden y sus ceros', () => {
  const items = [{code:'a',label:'A',count:1},{code:'b',label:'B',count:0},{code:'c',label:'C',count:5}]
  const cat = chartItems(items,'category')
  assert.deepEqual(cat.shown.map(o => o.code),['c','a'])
  assert.deepEqual(cat.empty.map(o => o.code),['b'])
  assert.deepEqual(chartItems(items,'range').shown.map(o => o.code),['a','b','c'])
  assert.equal(chartItems(items,'scale').empty.length,0)
})

test('las cifras clave cuentan personas sobre la base de cada pregunta', () => {
  const work=entry('T14',[{code:'organizacion',count:139},{code:'sin_trabajo',count:28},{code:'emprendimiento_tiempo_completo',count:17}])
  work.result.denominator=184
  const [trabajan]=keyFigures([work],'titulados')
  assert.deepEqual([trabajan.count,trabajan.base,Math.round(trabajan.percentage)],[156,184,85])
  assert.deepEqual(keyFigures([],'titulados'),[])
})
test('la escala de acuerdo se divide en desacuerdo, acuerdo y neutras', () => {
  const sides=agreementSides([{code:'totalmente_de_acuerdo'},{code:'parcialmente_de_acuerdo'},{code:'totalmente_desacuerdo'},{code:'no_sabe'}])
  assert.deepEqual([sides.neg.map(o=>o.code),sides.pos.map(o=>o.code),sides.neutral.map(o=>o.code)],[['totalmente_desacuerdo'],['parcialmente_de_acuerdo','totalmente_de_acuerdo'],['no_sabe']])
  assert.equal(agreementSides([{code:'insatisfecho'},{code:'satisfecho'}]),null)
})
