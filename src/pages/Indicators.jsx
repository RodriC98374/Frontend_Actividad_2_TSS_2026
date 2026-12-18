import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import CommitteeReport from '@/components/CommitteeReport.jsx'
import Triangulation from '@/components/Triangulation.jsx'
import useResource from '@/hooks/useResource.js'
import { PageTitle, Resource } from '@/components/ui.jsx'
import { ResultCard } from '@/pages/Results.jsx'
import { api } from '@/services/api.js'
import { number } from '@/utils/format.js'
import { compliance, complianceStates, evaluateIndicators, indicatorStates, missingText } from '@/utils/indicators.js'

const measureText = (value) => value ? `${number(Math.round(value.percentage))} % · ${number(value.count)} de ${number(value.base)}${value.aside ? ` · ${value.aside.label}: ${number(value.aside.count)}` : ''}` : '—'

export default function Indicators() {
  const { dataset } = useOutletContext()
  const path = `/datasets/${dataset.id}/analytics/overview`
  const graduates = useResource(path, { survey_type: 'titulados', filters: [] })
  const employers = useResource(path, { survey_type: 'empleadores', filters: [] })
  // Recomendaciones y metas guardadas en el estudio: las ve todo el equipo y salen en el informe.
  const reviews = useResource(`/datasets/${dataset.id}/indicator-reviews`)
  // Lo guardado se suma sin volver a cargar la lista, para que la tabla no se cierre ni salte al guardar.
  const [overrides, setOverrides] = useState({})
  const saved = { ...Object.fromEntries((reviews.data?.data || []).map((r) => [r.indicator_code, r])), ...overrides }
  const [drafts, setDrafts] = useState({})
  const [status, setStatus] = useState({})
  const draft = (code, key) => drafts[code]?.[key] ?? saved[code]?.[key] ?? ''
  const edit = (code, key, value) => setDrafts((d) => ({ ...d, [code]: { ...d[code], [key]: value } }))
  async function save(code, key) {
    const value = drafts[code]?.[key]
    if (value === undefined || value === (saved[code]?.[key] ?? '')) return
    setStatus((s) => ({ ...s, [code]: 'Guardando…' }))
    try {
      const result = await api.put(`/datasets/${dataset.id}/indicator-reviews/${code}`, { [key]: value === '' ? null : key === 'target' ? Number(value) : value })
      setOverrides((o) => ({ ...o, [code]: result.data }))
      setDrafts((d) => ({ ...d, [code]: { ...d[code], [key]: undefined } }))
      setStatus((s) => ({ ...s, [code]: 'Guardado en el estudio' }))
    } catch (e) {
      setStatus((s) => ({ ...s, [code]: e.message || 'No se pudo guardar' }))
    }
  }
  // Antes las recomendaciones vivían solo en el navegador: se ofrece pasarlas al estudio una vez.
  const localKey = `acredi:recomendaciones:${dataset.id}`
  const [local, setLocal] = useState(() => {
    try { return JSON.parse(localStorage.getItem(localKey)) || {} } catch { return {} }
  })
  const pending = reviews.data ? Object.entries(local).filter(([code, text]) => text?.trim() && !saved[code]?.note) : []
  async function moveLocal() {
    for (const [code, note] of pending) {
      const result = await api.put(`/datasets/${dataset.id}/indicator-reviews/${code}`, { note })
      setOverrides((o) => ({ ...o, [code]: result.data }))
    }
    try { localStorage.removeItem(localKey) } catch { /* sin almacenamiento: nada que borrar */ }
    setLocal({})
  }
  const [date] = useState(() => new Date().toLocaleDateString('es-BO'))
  const ready = graduates.data && employers.data && reviews.data
  const totals = {
    titulados: graduates.data?.data.total_responses,
    empleadores: employers.data?.data.total_responses,
  }
  // Desde el Panel se llega con ?i=I3.x y ese indicador se abre directamente.
  const [params] = useSearchParams()
  const [open, setOpen] = useState(() => params.get('i'))
  useEffect(() => {
    if (ready && params.get('i')) document.getElementById(`indicador-${params.get('i')}`)?.scrollIntoView({ block: 'start' })
  }, [ready, params])
  const withSurvey = (resource, survey) => (resource.data?.data.results || []).map((e) => ({ ...e, survey }))
  const rows = evaluateIndicators([...withSurvey(graduates, 'titulados'), ...withSurvey(employers, 'empleadores')])
    .map((row) => ({ ...row, target: saved[row.code]?.target ?? null, compliance: compliance(row, saved[row.code]?.target) }))
  const notes = Object.fromEntries(Object.entries(saved).map(([code, r]) => [code, r.note || '']))
  return (
    <>
      {ready && <CommitteeReport dataset={dataset} rows={rows} totals={totals} notes={notes} date={date} comparison={<Triangulation entries={[...withSurvey(graduates, 'titulados'), ...withSurvey(employers, 'empleadores')]} />} />}
      <div className="screen-only">
      <PageTitle
        title="Indicadores"
        description="Qué evidencia de las encuestas hay para cada indicador ARCUSUR de mercado."
        actions={
          <button className="button primary" disabled={!ready} onClick={() => window.print()}>
            Imprimir o guardar PDF
          </button>
        }
      />
      <p className="muted">
        «I3.1» es el indicador 1 del criterio 3 (mercado laboral). «Con datos» no significa que se cumpla: eso lo dice la meta del equipo.
        Relación con las preguntas provisional.
      </p>
      {pending.length > 0 && (
        <div className="notice">
          <p>Este navegador tiene {pending.length === 1 ? '1 recomendación guardada' : `${pending.length} recomendaciones guardadas`} solo aquí. Pásalas al estudio para que las vea todo el equipo.</p>
          <button className="button small" onClick={moveLocal}>Guardar en el estudio</button>
        </div>
      )}
      <Resource resource={graduates}>
        <Resource resource={employers}>
          <Resource resource={reviews}>
          <p className="indicator-totals">
            {Object.entries(indicatorStates).map(([state, title]) => `${title}: ${rows.filter((r) => r.state === state).length}`).join(' · ')}
          </p>
          <div className="table-scroll">
            <table className="indicator-table">
              <thead>
                <tr><th>Código</th><th>Indicador</th><th>Evidencia</th><th>Medida</th><th>Meta</th><th>Detalle</th></tr>
              </thead>
              {rows.map((row) => (
                <tbody key={row.code} id={`indicador-${row.code}`}>
                  <tr>
                    <td className="indicator-code">{row.code}</td>
                    <td>{row.title}</td>
                    <td><span className={`status indicator-${row.state}`}>{indicatorStates[row.state]}</span></td>
                    <td>{row.measure ? <>{measureText(row.value)}<small className="cell-sub">{row.measure.label}</small></> : <span className="muted">—</span>}</td>
                    <td>{row.compliance ? <>{row.target !== null && `${number(row.target)} % · `}<span className={`status compliance-${row.compliance}`}>{complianceStates[row.compliance]}</span></> : <span className="muted">—</span>}</td>
                    <td>
                      <button className="button small" aria-expanded={open === row.code} onClick={() => setOpen(open === row.code ? null : row.code)}>
                        {open === row.code ? 'Cerrar' : 'Ver'}
                      </button>
                    </td>
                  </tr>
                  {open === row.code && (
                    <tr>
                      <td colSpan={6} className="indicator-detail">
                        {row.manual && <p>{row.manual}</p>}
                        {row.missing.length > 0 && (
                          <p className="muted">Todavía sin respuestas sobre: {missingText(row.missing)}.</p>
                        )}
                        {row.measure && (
                          <div className="indicator-measure">
                            <p><strong>{row.measure.label}:</strong> {measureText(row.value)}</p>
                            <label>
                              Meta del equipo (%)
                              <input type="number" min="0" max="100" step="1" value={draft(row.code, 'target')} onChange={(e) => edit(row.code, 'target', e.target.value)} onBlur={() => save(row.code, 'target')} />
                            </label>
                          </div>
                        )}
                        {row.entries.filter((e) => !row.support?.includes(e.field.id)).map((e) => (
                          <ResultCard key={e.field.id} entry={e} datasetId={dataset.id} survey={e.survey} filters={[]} />
                        ))}
                        {row.entries.some((e) => row.support?.includes(e.field.id)) && <h4 className="indicator-support">Evidencia complementaria</h4>}
                        {row.entries.filter((e) => row.support?.includes(e.field.id)).map((e) => (
                          <ResultCard key={e.field.id} entry={e} datasetId={dataset.id} survey={e.survey} filters={[]} />
                        ))}
                        <label className="indicator-note">
                          Recomendación del equipo
                          <textarea rows={3} maxLength={3000} value={draft(row.code, 'note')} onChange={(e) => edit(row.code, 'note', e.target.value)} onBlur={() => save(row.code, 'note')} />
                        </label>
                        <small className="muted" role="status">{status[row.code] || 'Se guarda en el estudio al salir del campo; la ve todo el equipo.'}</small>
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </div>
          </Resource>
        </Resource>
      </Resource>
      </div>
    </>
  )
}
