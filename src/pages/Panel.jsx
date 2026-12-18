import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import useResource from '@/hooks/useResource.js'
import { Empty, Resource } from '@/components/ui.jsx'
import { DistributionChart, ThemeChart } from '@/components/ResultCharts.jsx'
import Triangulation from '@/components/Triangulation.jsx'
import { defaultChart } from '@/utils/charts.js'
import { shortTitle } from '@/utils/dashboard.js'
import { number, plural } from '@/utils/format.js'
import { compliance, complianceStates, evaluateIndicators, indicatorStates } from '@/utils/indicators.js'
import { panelTiles, pickCharts, trajectory } from '@/utils/panel.js'

const pct = (value) => `${number(Math.round(value))} %`

// Cifra de un indicador frente a la meta del equipo: barra de 0 a 100 % con una marca en la meta.
function Tile({ tile, datasetId }) {
  const { value, target } = tile
  return (
    <Link className="panel-tile" to={`/estudios/${datasetId}/indicadores?i=${tile.code}`}>
      <span className="panel-tile-label"><b>{tile.code}</b> {tile.label}</span>
      {value ? <>
        <strong>{pct(value.percentage)}</strong>
        <div className="bullet" role="img" aria-label={`${pct(value.percentage)}${target !== null ? `, meta ${number(target)} %` : ', sin meta'}`}>
          <span className="bullet-fill" style={{ width: `${value.percentage}%` }} />
          {target !== null && <span className="bullet-target" style={{ left: `${target}%` }} />}
        </div>
        <small>{number(value.count)} de {number(value.base)} {plural(value.base, 'persona', 'personas')}</small>
        {value.aside && <small>{value.aside.label}: <b>{number(value.aside.count)}</b></small>}
      </> : <strong className="muted">—</strong>}
      {!value ? <span className="panel-tile-state compliance-sin_medida">Sin respuestas todavía</span> : <span className={`panel-tile-state compliance-${tile.compliance}`}>
        {tile.compliance === 'cumple' ? '✓ ' : tile.compliance === 'no_cumple' ? '✕ ' : ''}
        {complianceStates[tile.compliance]}{target !== null && ` · meta ${number(target)} %`}
      </span>}
    </Link>
  )
}

function Trajectory({ steps }) {
  if (!steps.length) return null
  return (
    <section className="panel padded panel-section">
      <h2>Trayectoria de los titulados</h2>
      <div className="funnel">
        {steps.map((s) => (
          <div className="funnel-step" key={s.label}>
            <span>{s.label}</span>
            <div className="funnel-track"><span style={{ width: `${s.percentage}%` }} title={`${s.label}: ${number(s.count)} (${pct(s.percentage)})`} /></div>
            <strong>{number(s.count)}<small> · {pct(s.percentage)}</small></strong>
          </div>
        ))}
      </div>
    </section>
  )
}

function ChartCard({ entry }) {
  const data = entry.result
  return (
    <section className={`panel padded panel-chart${['range', 'number'].includes(entry.field.type) ? ' wide' : ''}`}>
      <h3>{shortTitle(entry.field)}</h3>
      <small className="muted">{number(data.denominator)} {plural(data.denominator, 'persona', 'personas')}</small>
      <DistributionChart data={data} type={defaultChart(entry)} title={shortTitle(entry.field)} fieldType={entry.field.type} />
    </section>
  )
}

function SurveyCharts({ title, entries, survey, datasetId }) {
  const charts = pickCharts(entries, survey)
  if (!charts.single.length && !charts.scale.length) return null
  return (
    <section className="panel-block">
      <header className="panel-block-head">
        <h2>{title}</h2>
        <Link className="screen-only" to={`/estudios/${datasetId}/estadisticas?encuesta=${survey}`}>Ver todas las preguntas</Link>
      </header>
      <div className="panel-charts">
        {charts.single.map((e) => <ChartCard key={e.field.id} entry={e} />)}
      </div>
      {charts.scale.length > 1 && <ThemeChart entries={charts.scale} title={charts.scaleTitle} />}
    </section>
  )
}

export default function Panel() {
  const { dataset } = useOutletContext()
  const [date] = useState(() => new Date().toLocaleDateString('es-BO'))
  const path = `/datasets/${dataset.id}/analytics/overview`
  const graduates = useResource(path, { survey_type: 'titulados', filters: [] })
  const employers = useResource(path, { survey_type: 'empleadores', filters: [] })
  const reviews = useResource(`/datasets/${dataset.id}/indicator-reviews`)
  const g = graduates.data?.data
  const e = employers.data?.data
  const targets = Object.fromEntries((reviews.data?.data || []).map((r) => [r.indicator_code, r.target]))
  const tag = (list, survey) => (list?.results || []).map((r) => ({ ...r, survey }))
  const all = [...tag(g, 'titulados'), ...tag(e, 'empleadores')]
  const rows = evaluateIndicators(all).map((r) => ({ ...r, target: targets[r.code] ?? null, compliance: compliance(r, targets[r.code]) }))
  const counts = Object.fromEntries(Object.keys(indicatorStates).map((s) => [s, rows.filter((r) => r.state === s).length]))
  const met = rows.filter((r) => r.compliance === 'cumple').length
  const withTarget = rows.filter((r) => r.compliance === 'cumple' || r.compliance === 'no_cumple').length
  return (
    <>
      <div className="print-only panel-print-head">
        <div className="report-logos">
          <img src="/brand/umss.png" alt="Universidad Mayor de San Simón" height="64" />
          <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" height="64" />
        </div>
        <p>{dataset.name}{dataset.reference_period ? ` · ${dataset.reference_period}` : ''} · {date}</p>
      </div>
      <div className="panel-head">
        <h1>Panel</h1>
        {g && e && <p><strong>{number(g.total_responses)}</strong> titulados · <strong>{number(e.total_responses)}</strong> empleadores</p>}
        <button type="button" className="button screen-only" disabled={!g || !e} onClick={() => window.print()}>Imprimir panel</button>
      </div>
      <Resource resource={graduates}>
        <Resource resource={employers}>
          <Resource resource={reviews}>
            {g && e && (!g.total_responses && !e.total_responses
              ? <Empty title="Todavía no hay respuestas incorporadas" action={<Link className="button primary" to={`/estudios/${dataset.id}/importar`}>Subir un archivo</Link>}>El panel se llena cuando se incorporan respuestas de titulados o empleadores.</Empty>
              : <>
                <section className="panel-tiles" aria-label="Cifras de los indicadores">
                  {panelTiles(rows).map((t) => <Tile key={t.code} tile={t} datasetId={dataset.id} />)}
                </section>

                <div className="panel-row">
                  <section className="panel padded panel-section">
                    <h2>Los 16 indicadores ARCUSUR</h2>
                    <p className="panel-summary">
                      {Object.entries(indicatorStates).map(([s, t]) => `${t}: ${counts[s]}`).join(' · ')}
                      {withTarget > 0 && ` · Metas cumplidas: ${met} de ${withTarget}`}
                    </p>
                    <ul className="indicator-grid">
                      {rows.map((r) => (
                        <li key={r.code}>
                          <Link to={`/estudios/${dataset.id}/indicadores?i=${r.code}`} className={`indicator-cell cell-${r.state}`} title={`${r.title}: ${indicatorStates[r.state]}`}>
                            <b>{r.code}</b>
                            <span>{r.title}</span>
                            <small>{indicatorStates[r.state]}{r.compliance === 'cumple' ? ' · ✓ meta' : r.compliance === 'no_cumple' ? ' · ✕ meta' : ''}</small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <aside className="panel padded panel-section panel-legend">
                    <h2>Cómo leer el panel</h2>
                    <ul>
                      <li><span className="chart-dot" style={{ background: 'var(--chart-1)' }} /> Sí, de acuerdo, trabaja</li>
                      <li><span className="chart-dot" style={{ background: 'var(--chart-4)' }} /> No, en desacuerdo, sin trabajo</li>
                      <li><span className="chart-dot" style={{ background: 'var(--chart-6)' }} /> No sabe</li>
                      <li><span className="bullet-key" /> Marca negra: meta que fija el equipo</li>
                    </ul>
                    <p>Cada porcentaje se calcula sobre quienes debían responder esa pregunta; por eso cada cifra muestra su base («134 de 184»).</p>
                    <p><b>Con datos</b>: todas sus preguntas tienen respuestas. <b>Parcial</b>: falta alguna o necesita lectura a mano. Cumplir lo dice la meta.</p>
                    <p className="muted">Relación preguntas–indicadores provisional, por confirmar con el docente.</p>
                  </aside>
                </div>

                <Trajectory steps={trajectory(tag(g, 'titulados'))} />
                <SurveyCharts title="Titulados" entries={tag(g, 'titulados')} survey="titulados" datasetId={dataset.id} />
                <SurveyCharts title="Empleadores" entries={tag(e, 'empleadores')} survey="empleadores" datasetId={dataset.id} />
                <Triangulation entries={all} />
              </>)}
          </Resource>
        </Resource>
      </Resource>
    </>
  )
}
