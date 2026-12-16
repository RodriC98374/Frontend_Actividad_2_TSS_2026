import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import CommitteeReport from '@/components/CommitteeReport.jsx'
import useResource from '@/hooks/useResource.js'
import { PageTitle, Resource } from '@/components/ui.jsx'
import { ResultCard } from '@/pages/Results.jsx'
import { evaluateIndicators, indicatorStates, missingText } from '@/utils/indicators.js'

export default function Indicators() {
  const { dataset } = useOutletContext()
  const path = `/datasets/${dataset.id}/analytics/overview`
  const graduates = useResource(path, { survey_type: 'titulados', filters: [] })
  const employers = useResource(path, { survey_type: 'empleadores', filters: [] })
  const withSurvey = (resource, survey) => (resource.data?.data.results || []).map((e) => ({ ...e, survey }))
  // Las recomendaciones quedan en este navegador; no se envían al servidor.
  const notesKey = `acredi:recomendaciones:${dataset.id}`
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(notesKey)) || {}
    } catch {
      return {}
    }
  })
  function setNote(code, text) {
    const next = { ...notes, [code]: text }
    setNotes(next)
    try {
      localStorage.setItem(notesKey, JSON.stringify(next))
    } catch {
      // Sin almacenamiento, el texto sigue disponible hasta cerrar la página.
    }
  }
  const [date] = useState(() => new Date().toLocaleDateString('es-BO'))
  const ready = graduates.data && employers.data
  const totals = {
    titulados: graduates.data?.data.total_responses,
    empleadores: employers.data?.data.total_responses,
  }
  const [open, setOpen] = useState(null)
  const rows = evaluateIndicators([...withSurvey(graduates, 'titulados'), ...withSurvey(employers, 'empleadores')])
  return (
    <>
      {ready && <CommitteeReport dataset={dataset} rows={rows} totals={totals} notes={notes} date={date} />}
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
        Cada fila es un indicador de la lista de acreditación ARCUSUR: «I3.1» es el indicador 1 del criterio 3
        (mercado laboral). La relación con las preguntas es provisional. «Con datos» no significa que el indicador se cumpla.
      </p>
      <Resource resource={graduates}>
        <Resource resource={employers}>
          <p className="indicator-totals">
            {Object.entries(indicatorStates).map(([state, title]) => `${title}: ${rows.filter((r) => r.state === state).length}`).join(' · ')}
          </p>
          <div className="table-scroll">
            <table className="indicator-table">
              <thead>
                <tr><th>Código</th><th>Indicador</th><th>Estado</th><th>Detalle</th></tr>
              </thead>
              {rows.map((row) => (
                <tbody key={row.code}>
                  <tr>
                    <td className="indicator-code">{row.code}</td>
                    <td>{row.title}</td>
                    <td><span className={`status indicator-${row.state}`}>{indicatorStates[row.state]}</span></td>
                    <td>
                      <button className="button small" aria-expanded={open === row.code} onClick={() => setOpen(open === row.code ? null : row.code)}>
                        {open === row.code ? 'Cerrar' : 'Ver'}
                      </button>
                    </td>
                  </tr>
                  {open === row.code && (
                    <tr>
                      <td colSpan={4} className="indicator-detail">
                        {row.manual && <p>{row.manual}</p>}
                        {row.missing.length > 0 && (
                          <p className="muted">Todavía sin respuestas sobre: {missingText(row.missing)}.</p>
                        )}
                        {row.entries.map((e) => (
                          <ResultCard key={e.field.id} entry={e} datasetId={dataset.id} survey={e.survey} filters={[]} />
                        ))}
                        <label className="indicator-note">
                          Recomendación del equipo
                          <textarea rows={3} maxLength={3000} value={notes[row.code] || ''} onChange={(e) => setNote(row.code, e.target.value)} />
                        </label>
                        <small className="muted">Se guarda solo en este navegador.</small>
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </div>
        </Resource>
      </Resource>
      </div>
    </>
  )
}
