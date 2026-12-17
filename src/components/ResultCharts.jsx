import { useId } from 'react'
import { number, plural } from '@/utils/format.js'
import { shortTitle } from '@/utils/dashboard.js'
import { agreementSides, chartColor, chartInk, chartItems, optionLabel, roundPct } from '@/utils/charts.js'
import { Table } from './ui.jsx'

export function DataTable({items}) {
  return <Table headers={['Respuesta','Personas','Porcentaje']}>{items.map(o => <tr key={o.code}><td>{o.label}</td><td>{number(o.count)}</td><td>{o.percentage == null ? '—' : `${number(o.percentage)} %`}</td></tr>)}</Table>
}

export function DistributionChart({data, type='bars', title, fieldType}) {
  const id = useId()
  if (!data.denominator) return <p className="panel-note">No hay respuestas válidas en la selección actual.</p>
  const {shown, empty} = chartItems(data.items, fieldType)
  return <>
    <DistributionShape data={data} items={shown} type={type} id={id} title={title} />
    {data.multiple_selection && <p className="muted chart-note">Cada persona pudo elegir varias opciones: los porcentajes son sobre personas y no suman 100 %.</p>}
    {empty.length > 0 && <p className="muted chart-note">Nadie eligió: {empty.map(o => o.label).join(', ')}.</p>}
  </>
}

const pct = (count, base) => base ? 100 * count / base : 0
const share = (list, base) => {
  const count = list.reduce((n, o) => n + o.count, 0)
  return {count, percentage: pct(count, base)}
}

// Escala de acuerdo centrada: desacuerdo hacia la izquierda y acuerdo hacia la derecha desde la línea del centro.
// Cada tramo muestra cuántas personas eligieron esa opción; el total de cada lado va arriba.
export function AgreementBar({items, base, label, legend = true}) {
  const sides = agreementSides(items)
  if (!sides || !base) return null
  const neg = share(sides.neg, base)
  const pos = share(sides.pos, base)
  const segment = (o, i) => {
    const width = pct(o.count, base)
    return <span key={o.code} style={{width:`${width}%`,background:chartColor(o.code,i),color:chartInk(o.code,i)}} title={`${o.label}: ${number(o.count)} ${plural(o.count, 'persona', 'personas')} (${number(Math.round(width * 10) / 10)} %)`}>{width >= 16 ? number(o.count) : ''}</span>
  }
  return <div className="agreement">
    <div className="agreement-totals"><span>Desacuerdo <strong>{number(Math.round(neg.percentage))} %</strong> · {number(neg.count)}</span><span>Acuerdo <strong>{number(Math.round(pos.percentage))} %</strong> · {number(pos.count)}</span></div>
    <div className="agreement-bar" role="img" aria-label={`${label}: desacuerdo ${number(neg.count)} personas, acuerdo ${number(pos.count)} personas, de ${number(base)}`}>
      <div className="agreement-half left">{sides.neg.map(segment)}</div>
      <div className="agreement-half right">{sides.pos.map(segment)}</div>
    </div>
    {sides.neutral.some(o => o.count) && <p className="muted agreement-neutral">{sides.neutral.filter(o => o.count).map(o => `${o.label}: ${number(o.count)} (${number(Math.round(pct(o.count, base)))} %)`).join(' · ')}</p>}
    {legend ? <ul className="chart-legend inline">{[...sides.neg, ...sides.pos, ...sides.neutral].map((o,i) => <li key={o.code}><span className="chart-dot" style={{background:chartColor(o.code,i)}} />{o.label} <strong>{number(o.count)}</strong></li>)}</ul>
      : <p className="agreement-counts">{[...sides.neg, ...sides.pos].map((o,i) => <span key={o.code}><span className="chart-dot" style={{background:chartColor(o.code,i)}} />{number(o.count)}</span>)}</p>}
  </div>
}

function DistributionShape({data, items, type, id, title}) {
  // El color sigue a la opción (su lugar en el cuestionario), no a su posición después de ordenar.
  const color = o => chartColor(o.code, data.items.indexOf(o))
  const ink = o => chartInk(o.code, data.items.indexOf(o))
  if (type === 'diverging' && agreementSides(data.items)) return <AgreementBar items={data.items} base={data.denominator} label={title} />
  if (type === 'stacked' && !data.multiple_selection) {
    return <div className="single-stack"><div className="stacked-track" role="img" aria-label={`${title}: ${items.map(o => `${optionLabel(o)} ${roundPct(o.percentage)}`).join(', ')}`}>{items.map(o => <span key={o.code} style={{flexBasis:`${100*o.count/data.denominator}%`,background:color(o),color:ink(o)}} title={`${o.label}: ${o.count} (${number(o.percentage)} %)`}>{o.percentage >= 7 ? number(o.count) : ''}</span>)}</div>
      <ul className="chart-legend">{items.map(o => <li key={o.code}><span className="chart-dot" style={{background:color(o)}} /><span>{optionLabel(o)}<strong>{number(o.count)} · {roundPct(o.percentage)}</strong></span></li>)}</ul></div>
  }
  if (type === 'pie' && !data.multiple_selection) {
    return <div className="pie-layout"><svg viewBox="0 0 220 220" role="img" aria-labelledby={id}><title id={id}>{`${title}: distribución sobre ${data.denominator} respuestas válidas`}</title>
      {items.map((o,i) => {
        const fraction = o.count / data.denominator
        const start = items.slice(0,i).reduce((sum,item) => sum + item.count,0) / data.denominator
        return <circle key={o.code} cx="110" cy="110" r="78" fill="none" stroke={color(o)} strokeWidth="36" pathLength="100" strokeDasharray={`${fraction*100} ${100-fraction*100}`} strokeDashoffset={-start*100} transform="rotate(-90 110 110)"><title>{`${o.label}: ${o.count} (${number(o.percentage)} %)`}</title></circle>
      })}<text x="110" y="108" textAnchor="middle" className="pie-total">{number(data.denominator)}</text><text x="110" y="131" textAnchor="middle">{plural(data.denominator, 'respuesta', 'respuestas')}</text></svg>
      <ul className="chart-legend">{items.map(o => <li key={o.code}><span className="chart-dot" style={{background:color(o)}} /><span>{optionLabel(o)}<strong>{number(o.count)} · {roundPct(o.percentage)}</strong></span></li>)}</ul></div>
  }
  if (type === 'columns') return <div className="column-chart"><div className="column-plot">{items.map(o => <div className="column-item" key={o.code}><div className="column-space"><span className="column-fill" style={{height:`${Math.max(0,o.percentage || 0)}%`,background:'var(--chart-1)'}} /><strong>{roundPct(o.percentage)}</strong></div><span>{optionLabel(o)}</span><small>{number(o.count)} {plural(o.count, 'persona', 'personas')}</small></div>)}</div></div>
  return <div className="horizontal-chart">{items.map(o => <div key={o.code}><div className="chart-row-label"><span>{optionLabel(o)}</span><strong>{number(o.count)} · {roundPct(o.percentage)}</strong></div><div className="chart-track"><span style={{width:`${o.percentage || 0}%`,background:'var(--chart-1)'}} /></div></div>)}</div>
}

export function ThemeChart({entries, compact=false, title="Valoraciones del tema"}) {
  const items = entries[0].result.items
  return <section className="panel padded theme-chart"><h2>{title}</h2><small className="muted">{entries.length} preguntas · base válida por pregunta</small>
    <ul className="chart-legend inline">{(agreementSides(items) ? [...agreementSides(items).neg, ...agreementSides(items).pos, ...agreementSides(items).neutral] : items).map((o,i) => <li key={o.code}><span className="chart-dot" style={{background:chartColor(o.code,i)}} />{o.label}</li>)}</ul>
    {(compact ? entries.slice(0,5) : entries).map(entry => <div className="theme-chart-row" key={entry.field.id}><div><strong>{shortTitle(entry.field)}</strong><small>{number(entry.result.denominator)} {plural(entry.result.denominator, 'respuesta válida', 'respuestas válidas')}</small></div>
      {entry.result.denominator ? <>{agreementSides(entry.result.items) ? <AgreementBar items={entry.result.items} base={entry.result.denominator} label={shortTitle(entry.field)} legend={false} /> : <div className="stacked-track" aria-hidden="true">{entry.result.items.map((o,i) => <span key={o.code} style={{flexBasis:`${100*o.count/entry.result.denominator}%`,background:chartColor(o.code,i),color:chartInk(o.code,i)}} title={`${o.label}: ${number(o.count)} (${number(o.percentage)} %)`}>{o.percentage >= 7 ? number(o.count) : ''}</span>)}</div>}<details><summary>Ver detalle</summary><p>{entry.field.label}</p><DataTable items={entry.result.items} /></details></> : <p>Sin respuestas válidas</p>}
    </div>)}
    {compact && entries.length > 5 && <details className="guided-details"><summary>Ver las {entries.length - 5} preguntas restantes</summary><ThemeChart entries={entries.slice(5)} title="Más valoraciones" /></details>}
  </section>
}

export function ChiSquareSummary({test}) {
  if (test === undefined) return null
  if (test === null) return <p className="notice">No se puede calcular chi cuadrado: cada pregunta necesita al menos dos opciones con respuestas.</p>
  const p = test.p_value < 0.001 ? 'menor que 0,001' : test.p_value.toLocaleString('es-BO', { maximumFractionDigits: 3 })
  return <div className="notice chi-square">
    <strong>{!test.reliable ? 'Datos insuficientes para concluir' : test.p_value < 0.05 ? 'Hay indicios de asociación' : 'No hay evidencia de asociación'}</strong>
    <p>χ² = {number(Math.round(test.statistic * 100) / 100)} · grados de libertad: {test.degrees_of_freedom} · p = {p} · V de Cramér = {number(Math.round(test.cramers_v * 100) / 100)}</p>
    <p className="muted">{test.reliable
      ? 'Umbral usado: p menor que 0,05. Una asociación no demuestra que una respuesta cause la otra.'
      : 'Hay celdas con muy pocos casos esperados; el valor p no es fiable.'}</p>
  </div>
}

export function RelationChart({data, rowLabel, columnLabel}) {
  if (!data.denominator) return <p className="notice">No hay participantes con respuestas válidas en ambas preguntas para esta selección.</p>
  const max = Math.max(1,...data.cells.map(c => c.count))
  return <><p>{number(data.denominator)} participantes con ambas respuestas válidas. Las celdas muestran personas, no una relación causal.</p>
    <ChiSquareSummary test={data.chi_square} />
    <p className="chart-axis-label">Filas: {rowLabel} · Columnas: {columnLabel}</p>
    <Table headers={[rowLabel,...data.columns.map(c => c.label)]}>{data.rows.map(row => <tr key={row.code}><th scope="row">{row.label}</th>{data.columns.map(column => {
      const cell = data.cells.find(c => c.row_code === row.code && c.column_code === column.code)
      const count = cell?.count || 0
      return <td key={column.code}><span className="heat-value" style={{background:`color-mix(in srgb, var(--chart-1) ${Math.round(count/max*75)}%, var(--surface))`,color:count/max > .6 ? 'var(--on-dark)' : 'var(--text)'}}>{number(count)}</span></td>
    })}</tr>)}</Table><p className="muted">Color más intenso = más participantes. La escala se ajusta al mayor conteo de esta comparación.</p></>
}
