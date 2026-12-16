import { useOutletContext } from 'react-router-dom'
import useResource from '@/hooks/useResource.js'
import { PageTitle, Resource } from '@/components/ui.jsx'
import { ResultCard } from '@/pages/Results.jsx'
import { number, plural } from '@/utils/format.js'
import { evaluateIndicators, indicatorStates } from '@/utils/indicators.js'

export default function Indicators() {
  const { dataset } = useOutletContext()
  const path = `/datasets/${dataset.id}/analytics/overview`
  const graduates = useResource(path, { survey_type: 'titulados', filters: [] })
  const employers = useResource(path, { survey_type: 'empleadores', filters: [] })
  const withSurvey = (resource, survey) => (resource.data?.data.results || []).map((e) => ({ ...e, survey }))
  const rows = evaluateIndicators([...withSurvey(graduates, 'titulados'), ...withSurvey(employers, 'empleadores')])
  return (
    <>
      <PageTitle
        title="Indicadores"
        description="Qué evidencia de las encuestas hay para cada indicador ARCUSUR de mercado."
      />
      <p className="notice">
        Relación provisional, pendiente de aprobar con el docente. «Con datos» significa que hay
        respuestas para revisar, no que el indicador se cumpla.
      </p>
      <Resource resource={graduates}>
        <Resource resource={employers}>
          <div className="stat-strip">
            {Object.entries(indicatorStates).map(([state, title]) => (
              <div key={state}>
                <span>{title}</span>
                <strong>{number(rows.filter((r) => r.state === state).length)}</strong>
              </div>
            ))}
          </div>
          {rows.map((row) => (
            <section className="panel padded indicator" key={row.code}>
              <div className="indicator-heading">
                <h2>{row.code} · {row.title}</h2>
                <span className={`status indicator-${row.state}`}>{indicatorStates[row.state]}</span>
              </div>
              {row.manual && <p className="muted">{row.manual}</p>}
              {row.missing.length > 0 && (
                <p className="muted">Sin respuestas en: {row.missing.map((ids) => ids.join(' o ')).join(', ')}.</p>
              )}
              {row.entries.length > 0 && (
                <details className="guided-details">
                  <summary>
                    Ver evidencia ({row.entries.length} {plural(row.entries.length, 'pregunta', 'preguntas')})
                  </summary>
                  {row.entries.map((e) => (
                    <ResultCard key={e.field.id} entry={e} datasetId={dataset.id} survey={e.survey} filters={[]} />
                  ))}
                </details>
              )}
            </section>
          ))}
        </Resource>
      </Resource>
    </>
  )
}
