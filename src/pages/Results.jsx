import { useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import useResource from '@/hooks/useResource.js'
import { api } from '@/services/api.js'
import { ActionForm, PageTitle, Resource, Select, Field, Empty, Table } from '@/components/ui.jsx'
import { resultsCsv, downloadCsv, completeness, completenessCsv } from '@/utils/exportAll.js'
import { number, label, plural } from '@/utils/format.js'
import { topics, topicFor, populationFilter } from '@/utils/workflow.js'
import VisualSummary from '@/components/VisualSummary.jsx'
import { shortTitle } from '@/utils/dashboard.js'
import CompareResults from '@/components/CompareResults.jsx'
import { DistributionChart, DataTable, ThemeChart } from '@/components/ResultCharts.jsx'
import { chartLabels, chartOptions, defaultChart, scaleGroups, keyFigures } from '@/utils/charts.js'

export default function Results() {
  const { dataset } = useOutletContext()
  const [params] = useSearchParams()
  const [survey, setSurvey] = useState(params.get('encuesta') === 'empleadores' ? 'empleadores' : 'titulados')
  const [topic, setTopic] = useState('all')
  const [population, setPopulation] = useState('')
  const [value, setValue] = useState('')
  const [fieldFilters, setFilters] = useState([])
  const [origin, setOrigin] = useState('')
  // El origen viaja como un filtro más: así se aplica a gráficos, cruces y descargas.
  const filters = [...(origin ? [{field_id:'origen', operator:'eq', value:origin}] : []), ...fieldFilters]
  const [comparing, setComparing] = useState(false)
  const [comparison, setComparison] = useState(null)
  const [currentYear] = useState(() => new Date().getFullYear())
  const summary = useResource(`/datasets/${dataset.id}/analytics/overview`, { survey_type: survey, filters })
  const data = summary.data?.data
  const fields = (data?.results || []).map(r => r.field)
  const populationFields = fields.filter(f => ['X01', 'X02', 'X03', 'X04', 'T14', 'E02', 'E03', 'E04'].includes(f.id))
  const selected = populationFields.find(f => f.id === population)
  const availableTopics = new Set(fields.map(f => topicFor(f.id)))
  const visible = (data?.results || []).filter(r => topic === 'all' || topicFor(r.field.id) === topic)
  const figures = keyFigures(data?.results || [], survey)
  const groups = Object.entries(topics).filter(([id]) => id !== 'all').map(([id,title]) => ({id,title,entries:visible.filter(e => topicFor(e.field.id) === id)})).filter(g => g.entries.length)
  return <>
    <PageTitle title="Resultados" actions={<button className="button primary" disabled={!data?.results.length} onClick={() => downloadCsv(resultsCsv([{ survey, results: data.results }]), `resultados-${survey}.csv`)}>Descargar todas las preguntas</button>} />
    <section className="panel padded">
      <div className="results-filters">
        <Select label="Encuesta" value={survey} onChange={e => { setSurvey(e.target.value); setTopic('all'); setFilters([]); setPopulation(''); setValue('') }} options={[{value:'titulados',label:'Titulados'},{value:'empleadores',label:'Empleadores'}]} />
        <Select label="Origen de las respuestas" value={origin} onChange={e => setOrigin(e.target.value)} options={[{value:'',label:'Archivos y formulario'},{value:'import',label:'Solo archivos importados'},{value:'direct',label:'Solo formulario directo'}]} />

      </div>
      <nav className="results-tabs" aria-label="Temas de resultados">{Object.entries(topics).filter(([id]) => id === 'all' || availableTopics.has(id)).map(([id,title]) => <button type="button" key={id} className={topic === id ? 'active' : ''} aria-pressed={topic === id} onClick={() => setTopic(id)}>{id === 'all' ? 'Resumen' : title}</button>)}</nav>
      <details className="guided-details">
        <summary>Filtrar participantes {fieldFilters.length ? '(selección aplicada)' : '(todas las respuestas)'}</summary>
        <ActionForm submit="Aplicar selección" protectChanges={false} onSubmit={async () => setFilters(populationFilter(selected, value))}>
          <div className="form-grid">
            <Select label="Limitar por información" value={population} onChange={e => {setPopulation(e.target.value); setValue('')}} options={[{value:'',label:'Todas las respuestas'}, ...populationFields.map(f => ({value:f.id,label:f.label}))]} />
            {selected && (selected.type === 'number'
              ? <Field label="Año" type="number" min="1900" max={currentYear} step="1" required value={value} onChange={e => setValue(e.target.value)} />
              : <Select label="Mostrar respuestas de" required value={value} onChange={e => setValue(e.target.value)} options={[{value:'',label:'Elige una opción'}, ...selected.options.map(o => ({value:o.code,label:o.label}))]} />)}
          </div>
        </ActionForm>
      </details>
      {fieldFilters.length > 0 && <div className="notice">Selección aplicada: {fields.find(f => f.id === fieldFilters[0].field_id)?.label} · {Array.isArray(fieldFilters[0].value) ? fieldFilters[0].value[0] : fields.find(f => f.id === fieldFilters[0].field_id)?.options.find(o => o.code === fieldFilters[0].value)?.label || String(fieldFilters[0].value)} <button className="button small" onClick={() => {setFilters([]);setPopulation('');setValue('')}}>Ver todas las respuestas</button></div>}
    </section>
    <Resource resource={summary}>
      {data && <>
        <p className="results-base" aria-live="polite"><strong>{number(data.filtered_responses)} {plural(data.filtered_responses, 'participante', 'participantes')}</strong> en la selección, de {number(data.total_responses)} incorporados{origin && ` (${origin === 'import' ? 'solo archivos' : 'solo formulario'})`}. Cada gráfico indica su base.</p>
        {figures.length > 0 && <section className="key-figures" aria-label="Cifras clave">{figures.map(f => <div key={f.title}><span>{f.title}</span><strong>{number(Math.round(f.percentage))} %</strong><small>{number(f.count)} de {number(f.base)}</small><p>{f.reading}</p></div>)}</section>}
        {data.total_responses > 0 && <Completeness survey={survey} results={data.results} />}
        {data.total_responses > 0 && <div className="results-mode" role="group" aria-label="Tipo de análisis">
          <button type="button" className="button" aria-pressed={!comparing} onClick={() => setComparing(false)}>Una pregunta a la vez</button>
          <button type="button" className="button" aria-pressed={comparing} onClick={() => setComparing(true)}>Cruzar dos preguntas</button>
        </div>}
        {!comparing && data.total_responses > 0 && <div className="results-actions"><strong>{topic === 'all' ? 'Resumen de respuestas' : topics[topic]}</strong></div>}
        {comparing && <CompareResults key={`${dataset.id}-${survey}`} datasetId={dataset.id} survey={survey} fields={fields} filters={filters} version={data.data_version} onRefresh={summary.reload} selection={comparison?.datasetId === dataset.id && comparison?.survey === survey ? comparison : null} onSelectionChange={spec => setComparison({...spec,datasetId:dataset.id,survey})} />}
        {comparing && data.total_responses > 0 ? null : !data.total_responses ? <Empty title="Todavía no hay respuestas incorporadas de esta encuesta" action={<Link className="button primary" to={`/estudios/${dataset.id}/importar`}>Subir un archivo</Link>}>Si ya subiste un Excel, abre su resumen y confirma la incorporación. También puedes elegir el otro tipo de encuesta.</Empty>
          : !visible.length ? <Empty title="No hay preguntas analizables para este tema">Los textos libres, contactos y números con unidad sin confirmar no generan gráficos automáticamente.</Empty>
          : topic === 'all' ? <VisualSummary entries={data.results} datasetId={dataset.id} survey={survey} filters={filters} version={data.data_version} onRefresh={summary.reload} />
          : groups.map(group => <section className="results-topic" key={group.id}><header><small className="eyebrow">{group.entries.length} {plural(group.entries.length, 'pregunta', 'preguntas')}</small><h2>{group.title}</h2></header>{scaleGroups(group.entries).map((entries,i) => <ThemeChart key={i} entries={entries} />)}<div className="results-grid">{group.entries.filter(e => !scaleGroups(group.entries).some(g => g.includes(e))).map(entry => <ResultCard key={`${entry.field.id}-${data.data_version}-${JSON.stringify(filters)}`} entry={entry} datasetId={dataset.id} survey={survey} filters={filters} />)}</div>{scaleGroups(group.entries).length > 0 && <details className="guided-details"><summary>Consultar preguntas individuales y descargar resultados</summary><div className="results-grid">{scaleGroups(group.entries).flat().map(entry => <ResultCard key={entry.field.id} entry={entry} datasetId={dataset.id} survey={survey} filters={filters} />)}</div></details>}</section>)}
      </>}
    </Resource>

  </>
}

function Completeness({ survey, results }) {
  const rows = completeness(results)
  const titles = Object.fromEntries(results.map(r => [r.field.id, shortTitle(r.field)]))
  const low = rows.filter(r => r.percentage !== null && r.percentage < 80).length
  return <details className="guided-details completeness">
    <summary>Completitud por pregunta {low ? `(${low} ${plural(low, 'pregunta', 'preguntas')} bajo 80 %)` : '(todas sobre 80 %)'}</summary>
    <p className="panel-note">Respuestas válidas sobre las personas a quienes correspondía responder. No se cuentan quienes saltaron la pregunta por la lógica del cuestionario.</p>
    <Table headers={['Pregunta', {label:'Válidas',className:'numeric'}, {label:'Sin respuesta',className:'numeric'}, {label:'Inválidas',className:'numeric'}, {label:'Saltadas',className:'numeric'}, {label:'Completitud',className:'numeric'}]}>
      {rows.map(r => <tr key={r.id}><td title={r.label}><strong>{r.id}</strong> · {titles[r.id]}</td><td className="numeric">{number(r.valid)}</td><td className="numeric">{number(r.blank)}</td><td className="numeric">{number(r.invalid)}</td><td className="numeric">{number(r.skipped)}</td><td className="numeric">{r.percentage === null ? '—' : `${number(r.percentage)} %`}</td></tr>)}
    </Table>
    <button type="button" className="button" onClick={() => downloadCsv(completenessCsv(survey, rows), `completitud-${survey}.csv`)}>Descargar completitud</button>
  </details>
}

// Respuestas escritas y su clasificación por palabras clave, para revisar las «Sin clasificar».
function TextAnswers({ datasetId, survey, field }) {
  const [open, setOpen] = useState(false)
  const list = useResource(open ? `/datasets/${datasetId}/text-answers` : null, { survey_type: survey, field_id: field.id })
  const labels = Object.fromEntries((list.data?.data.options || []).map(o => [o.code, o.label]))
  const answers = [...(list.data?.data.answers || [])].sort((a, b) => b.categories.includes('sin_clasificar') - a.categories.includes('sin_clasificar'))
  return <details className="guided-details" onToggle={e => setOpen(e.currentTarget.open)}><summary>Ver respuestas escritas y su clasificación</summary>
    <p className="muted">Clasificadas por palabras clave; las «Sin clasificar» van primero para revisarlas.</p>
    <Resource resource={list}>{list.data && <Table headers={['Respuesta', 'Categorías']}>{answers.map((a, i) => <tr key={i}><td>{a.text}</td><td>{a.categories.map(c => labels[c] || c).join(' · ')}</td></tr>)}</Table>}</Resource>
  </details>
}

// Tarjeta de una pregunta: título, cuántas personas respondieron y el gráfico.
// Cambiar el tipo de gráfico, la tabla, el texto completo y la descarga van juntos en «Opciones».
export function ResultCard({ entry, datasetId, survey, filters }) {
  const { field, kind, result: data } = entry
  const [chart, setChart] = useState(kind === 'distribution' ? defaultChart(entry) : 'bars')
  const type = kind === 'distribution' && chartOptions(entry).includes(chart) ? chart : defaultChart(entry)
  return <section className={`panel result-card${field.type === 'range' ? ' wide' : ''}`}>
    <div className="panel-heading"><div><h2>{shortTitle(field)}</h2><p>{number(data.denominator)} de {number(data.total_responses)} {plural(data.total_responses, 'persona', 'personas')}</p></div></div>
    {data.denominator === 0 ? <p className="panel-note">Sin respuestas válidas en la selección actual.</p> : kind === 'distribution'
      ? <DistributionChart data={data} type={type} title={field.label} fieldType={field.type} />
      : <dl className="metrics-grid">{[['mean','Promedio'],['min','Mínimo'],['max','Máximo']].map(([k,t]) => <div key={k}><dt>{t}</dt><dd>{number(data[k])}</dd></div>)}</dl>}
    <details className="guided-details card-options"><summary>Opciones</summary>
      {kind === 'distribution' && data.denominator > 0 && <Select label="Ver como" value={type} onChange={e => setChart(e.target.value)} options={chartOptions(entry).map(value => ({value,label:chartLabels[value]}))} />}
      <p>{field.label}</p>
      {kind === 'distribution' && data.denominator > 0 && <DataTable items={data.items} />}
      {field.classified_text && <TextAnswers datasetId={datasetId} survey={survey} field={field} />}
      <ul>{Object.entries(data.states).filter(([,n]) => n > 0).map(([s,n]) => <li key={s}>{label(s)}: {number(n)}</li>)}</ul>
      <ActionForm submit="Descargar resultado" protectChanges={false} onSubmit={async form => {
        const format = form.get('format')
        const { data: exported } = await api.post(`/datasets/${datasetId}/exports`, {survey_type:survey,field_id:field.id,kind,filters,format,expected_data_version:data.data_version})
        const blob = await api.download(`/exports/${exported.id}/download`)
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `acredi-${field.id}.${format}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
      }}><Select label="Formato" name="format" options={[{value:'xlsx',label:'Excel'},{value:'csv',label:'CSV'}]} /></ActionForm>
    </details>
  </section>
}
