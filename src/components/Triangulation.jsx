import { AgreementBar } from '@/components/ResultCharts.jsx'
import { number, plural } from '@/utils/format.js'

// Mismo tema, dos miradas: lo que dicen los titulados y lo que dicen los empleadores.
// Cada lado responde su propia pregunta; se comparan acuerdo y desacuerdo, con la cantidad de personas.
const triangulationPairs = [
  ['Valoración global de la formación', 'T23', 'Satisfacción con la formación recibida', 'P06', 'La formación permite un desempeño destacado'],
  ['La formación responde a lo que pide el trabajo', 'T24', 'Concordancia entre formación y requerimientos', 'P05', 'El perfil declarado es coherente con el desempeño'],
  ['El trabajo corresponde a la carrera', 'T44', 'Sus labores son pertinentes a su formación', 'P02', 'El título es consistente con las competencias demostradas'],
]

function Side({ who, question, entry }) {
  const data = entry?.result
  return (
    <div className="triangulation-side">
      <strong>{who}</strong>
      <small>{question}{data?.denominator ? ` · ${number(data.denominator)} ${plural(data.denominator, 'respuesta válida', 'respuestas válidas')}` : ''}</small>
      {data?.denominator ? <AgreementBar items={data.items} base={data.denominator} label={`${who}: ${question}`} legend={false} /> : <p className="muted">Sin respuestas válidas todavía.</p>}
    </div>
  )
}

export default function Triangulation({ entries }) {
  const byId = new Map(entries.map((e) => [e.field.id, e]))
  const pairs = triangulationPairs.filter(([, a, , b]) => byId.get(a)?.result?.denominator || byId.get(b)?.result?.denominator)
  if (!pairs.length) return null
  return (
    <section className="panel padded triangulation">
      <h2>Titulados frente a empleadores</h2>
      <p className="muted">Cada lado responde su propia pregunta sobre el mismo tema. Las escalas no son iguales: en empleadores «Parcialmente de acuerdo» cuenta como acuerdo y «No sabe» se muestra aparte.</p>
      {pairs.map(([theme, a, qa, b, qb]) => (
        <div className="triangulation-pair" key={theme}>
          <h3>{theme}</h3>
          <div className="triangulation-sides">
            <Side who="Titulados" question={qa} entry={byId.get(a)} />
            <Side who="Empleadores" question={qb} entry={byId.get(b)} />
          </div>
        </div>
      ))}
    </section>
  )
}
