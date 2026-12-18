import { DataTable } from '@/components/ResultCharts.jsx'
import { number, plural, surveyLabels } from '@/utils/format.js'
import { shortTitle } from '@/utils/dashboard.js'
import { complianceStates, indicatorStates, missingText } from '@/utils/indicators.js'

function Evidence({ entry }) {
  const { field, result, survey } = entry
  return (
    <div className="report-evidence">
      <h4>{shortTitle(field)}</h4>
      <p>
        {surveyLabels[survey]}: {number(result.denominator)} {plural(result.denominator, 'respuesta válida', 'respuestas válidas')} de {number(result.total_responses)}.
      </p>
      {result.items
        ? <DataTable items={result.items} />
        : <p>Promedio {number(result.mean)} · mínimo {number(result.min)} · máximo {number(result.max)}</p>}
    </div>
  )
}

// Solo se ve al imprimir o guardar como PDF.
export default function CommitteeReport({ dataset, rows, totals, notes, date, comparison = null }) {
  return (
    <article className="print-only report">
      <div className="report-logos">
        <img src="/brand/umss.png" alt="Universidad Mayor de San Simón" height="64" />
        <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" height="64" />
      </div>
      <h1>Informe de evidencia para el comité de acreditación</h1>
      <p>Universidad Mayor de San Simón · Ingeniería de Sistemas</p>
      <p>
        Estudio: {dataset.name}{dataset.reference_period ? ` · ${dataset.reference_period}` : ''} · Fecha: {date}
      </p>
      <p>Respuestas: {number(totals.titulados)} de titulados y {number(totals.empleadores)} de empleadores.</p>
      <p>
        Relación provisional entre indicadores y preguntas, pendiente de aprobar. «Con datos» significa que
        hay respuestas para revisar, no que el indicador se cumpla.
      </p>
      {comparison}
      {rows.map((row) => (
        <section key={row.code} className="report-indicator">
          <h2>{row.code} · {row.title}</h2>
          <p><strong>Estado:</strong> {indicatorStates[row.state]}</p>
          {row.measure && <p><strong>{row.measure.label}:</strong> {row.value ? `${number(Math.round(row.value.percentage))} % (${number(row.value.count)} de ${number(row.value.base)})${row.value.aside ? ` · ${row.value.aside.label}: ${number(row.value.aside.count)}` : ''}` : 'sin datos'}{row.target !== null && row.target !== undefined ? ` · Meta: ${number(row.target)} % · ${complianceStates[row.compliance]}` : ' · Meta: sin definir'}</p>}
          {row.manual && <p>{row.manual}</p>}
          {row.missing.length > 0 && <p>Todavía sin respuestas sobre: {missingText(row.missing)}.</p>}
          {row.entries.map((e) => <Evidence key={e.field.id} entry={e} />)}
          <h3>Recomendación del equipo</h3>
          <p className="report-note">{notes[row.code]?.trim() || 'Sin recomendación registrada.'}</p>
        </section>
      ))}
    </article>
  )
}
