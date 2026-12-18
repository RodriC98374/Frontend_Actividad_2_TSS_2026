import { useConfirmDiscard } from '@/context/unsaved.js'
import { useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'
import useResource from '@/hooks/useResource.js'
import { api } from '@/services/api.js'
import { useAuth } from '@/context/auth.js'
import {
  ActionForm,
  Field,
  Select,
  PageTitle,
  Resource,
  Empty,
  Status,
  Table,
  Pagination,
  Icon,
  ErrorNotice,
} from '@/components/ui.jsx'
import { date, number, surveyLabels } from '@/utils/format.js'

export default function Studies() {
  const confirmDiscard = useConfirmDiscard()
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const resource = useResource('/datasets', { page, per_page: 15 })
  const navigate = useNavigate()
  return (
    <>
      <PageTitle
        title="Estudios"
        description="Cada estudio reúne sus archivos, respuestas y resultados."
        actions={
          <button
            className="button primary"
            onClick={() => { if (!creating || confirmDiscard()) setCreating(!creating) }}
          >
            <Icon name="plus" />
            {creating ? 'Cerrar formulario' : 'Nuevo estudio'}
          </button>
        }
      />
      {creating && (
        <section className="panel form-panel">
          <h2>Crear un estudio</h2>
          <p className="form-intro">Define el alcance de la encuesta. Después podrás importar archivos o recibir respuestas.</p>
          <ActionForm
            submit="Crear estudio"
            onSubmit={async (form) => {
              const { data } = await api.post(
                '/datasets',
                Object.fromEntries(form),
              )
              navigate(`/estudios/${data.id}`)
            }}
          >
            <div className="form-grid">
              <Field
                label="Nombre del estudio"
                name="name"
                required
                maxLength={255}
                placeholder="Seguimiento a titulados 2026"
              />
              <Field
                label="Periodo de referencia"
                name="reference_period"
                maxLength={255}
                placeholder="Gestión 2026"
              />
            </div>
            <Field label="Descripción">
              {(id) => (
                <textarea
                  id={id}
                  name="description"
                  rows={3}
                  maxLength={5000}
                />
              )}
            </Field>
          </ActionForm>
        </section>
      )}
      <Resource resource={resource}>
        {resource.data?.data.length ? (
          <section className="panel">
            <div className="panel-heading">
              <h2>Todos los estudios</h2>
              <span className="muted">
                {number(resource.data.meta.total)} en total
              </span>
            </div>
            <Table headers={['Estudio', 'Periodo', 'Estado', 'Creado', '']}>
              {resource.data?.data.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link className="entity-link" to={`/estudios/${item.id}`}>
                      {item.name}
                    </Link>
                    <small className="cell-sub">
                      {item.description || 'Sin descripción'}
                    </small>
                  </td>
                  <td>{item.reference_period || '—'}</td>
                  <td>
                    <Status value={item.status} />
                  </td>
                  <td>{date(item.created_at)}</td>
                  <td>
                    <Link className="button small" to={`/estudios/${item.id}/estadisticas`}>
                      Abrir
                      <Icon name="arrow" size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination meta={resource.data?.meta} onPage={setPage} />
          </section>
        ) : !creating ? (
          <Empty
            title="Tu primer estudio empieza aquí"
            action={
              <button
                className="button primary"
                onClick={() => setCreating(true)}
              >
                Crear un estudio
              </button>
            }
          >
            Crea un estudio para cargar archivos o recibir respuestas por
            formulario.
          </Empty>
        ) : null}
      </Resource>
    </>
  )
}

export function StudyLayout() {
  const { datasetId } = useParams()
  const resource = useResource(`/datasets/${datasetId}`)
  const dataset = resource.data?.data
  return (
    <Resource resource={resource}>
      {dataset && (
        <>
          <div className="breadcrumb">
            <Link to="/estudios">Estudios</Link>
            <span>/</span>
            <span>{dataset.name}</span>
            <Status value={dataset.status} />
          </div>
          <nav className="tabs" aria-label="Secciones del estudio">
            {[
              ['/panel', 'Panel'],
              ['/indicadores', 'Indicadores'],
              ['/estadisticas', 'Resultados'],
              ['', 'Resumen'],
              ['/importar', 'Importar archivo'],
              ['/respuestas', 'Respuestas'],
              ['/invitaciones', 'Invitaciones'],
            ].map(([path, text]) => (
              <NavLink
                end={path === ''}
                key={path}
                to={`/estudios/${datasetId}${path}`}
              >
                {text}
              </NavLink>
            ))}
          </nav>
          <Outlet context={{ dataset, refreshDataset: resource.reload }} />
        </>
      )}
    </Resource>
  )
}

const duplicateReasons = {
  same_email: 'mismo correo',
  same_phone: 'mismo teléfono',
  identical_answers: 'respuestas idénticas',
}

// Una misma persona puede llegar por el Excel y por el formulario: se avisa y se decide, nunca se borra sola.
function PossibleDuplicates({ datasetId, survey, onChange }) {
  const resource = useResource(`/datasets/${datasetId}/duplicates`, { survey_type: survey })
  const groups = resource.data?.data.groups || []
  const exclude = async (response) => {
    await api.patch(`/responses/${response.id}`, {
      expected_response_revision: response.response_revision,
      reason: 'Respuesta repetida de la misma persona',
      included: false,
    })
    resource.reload()
    onChange()
  }
  if (!groups.length) return null
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Posibles respuestas repetidas · {surveyLabels[survey]}</h2>
      </div>
      <div className="panel-body">
        <p>
          Cada grupo podría ser la misma persona contada más de una vez. Revisa y excluye la
          que sobra; la excluida se conserva en el historial y puede volver a incluirse.
        </p>
        {groups.map((group) => (
          <div key={group.responses.map((r) => r.id).join()}>
          <p><strong>Coinciden en: {group.reasons.map((r) => duplicateReasons[r]).join(', ')}</strong></p>
          <Table headers={['Origen', 'Fecha', '']}>
            {group.responses.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={`/respuestas/${r.id}`}>
                    {r.source_kind === 'import' ? `Archivo «${r.source_name}», fila ${r.source_row_number}` : 'Formulario'}
                  </Link>
                </td>
                <td>{date(r.created_at)}</td>
                <td>
                  <button type="button" className="button small" onClick={() => exclude(r)}>Excluir esta</button>
                </td>
              </tr>
            ))}
          </Table>
          </div>
        ))}
      </div>
    </section>
  )
}

export function StudyOverview() {
  const { user } = useAuth()
  const { dataset } = useOutletContext()
  const summary = useResource(`/datasets/${dataset.id}/summary`)
  const imports = useResource('/imports', { per_page: 5, dataset_id: dataset.id })
  const counts = summary.data?.data.counts || []
  const included = counts
    .filter((c) => c.included)
    .reduce((n, c) => n + Number(c.count), 0)
  const excluded = counts
    .filter((c) => !c.included)
    .reduce((n, c) => n + Number(c.count), 0)
  return (
    <>
      <PageTitle
        title={dataset.name}
        description={
          dataset.description ||
          `Estudio de encuestas${dataset.reference_period ? ` · ${dataset.reference_period}` : ''}`
        }
        actions={user.can_import_files && (
          <Link className="button primary" to="importar">
            <Icon name="upload" />
            Importar archivo
          </Link>
        )}
      />
      <Resource resource={summary}>
        <div className="stat-strip">
          <div>
            <span>Respuestas incluidas</span>
            <strong>{number(included)}</strong>
          </div>
          <div>
            <span>Respuestas excluidas</span>
            <strong>{number(excluded)}</strong>
          </div>
        </div>
        <div>
          <section className="panel">
            <div className="panel-heading">
              <h2>Origen de las respuestas</h2>
              <Link to="respuestas">Ver respuestas</Link>
            </div>
            {counts.length ? (
              <Table
                headers={[
                  'Encuesta',
                  'Origen',
                  'Incluidas',
                  { label: 'Respuestas', className: 'numeric' },
                ]}
              >
                {counts.map((c, i) => (
                  <tr key={i}>
                    <td>{surveyLabels[c.survey_type]}</td>
                    <td>
                      {c.source_kind === 'import' ? 'Archivo' : 'Formulario'}
                    </td>
                    <td>{c.included ? 'Sí' : 'No'}</td>
                    <td className="numeric">{number(c.count)}</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <div className="panel-body">
                <p>Aún no hay respuestas incorporadas.</p>
                <p className="muted">
                  Puedes importar un archivo o crear una invitación individual.
                </p>
              </div>
            )}
          </section>
        </div>
      </Resource>
      {['titulados', 'empleadores'].map((survey) => (
        <PossibleDuplicates key={survey} datasetId={dataset.id} survey={survey} onChange={summary.reload} />
      ))}
      <Resource resource={imports}>
        {imports.data?.data.some((i) => i.dataset_id === dataset.id) && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Archivos recientes</h2>
              <Link to={`/importaciones?dataset_id=${dataset.id}`}>Ver todas las importaciones</Link>
            </div>
            <Table headers={['Archivo', 'Estado', 'Fecha']}>
              {imports.data.data
                .filter((i) => i.dataset_id === dataset.id)
                .map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link to={`/importaciones/${i.id}`}>
                        {i.original_name}
                      </Link>
                    </td>
                    <td>
                      <Status value={i.replaced_by_import_id ? 'replaced' : i.status} />
                    </td>
                    <td>{date(i.created_at)}</td>
                  </tr>
                ))}
            </Table>
          </section>
        )}
      </Resource>
      {summary.data && !counts.length && <DeleteStudy dataset={dataset} />}
    </>
  )
}

// Solo un estudio sin respuestas se puede eliminar (pruebas o creado por error); las respuestas son evidencia.
function DeleteStudy({ dataset }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  return (
    <details className="guided-details delete-study">
      <summary>Eliminar este estudio</summary>
      <p>Este estudio no tiene respuestas. Al eliminarlo se borran también sus archivos subidos, invitaciones y metas. No se puede deshacer.</p>
      <ActionForm
        submit="Eliminar estudio"
        protectChanges={false}
        submitDisabled={name !== dataset.name}
        onSubmit={async () => {
          await api.delete(`/datasets/${dataset.id}`, { body: { confirm_name: name } })
          navigate('/estudios')
        }}
      >
        <Field label={`Escribe el nombre del estudio para confirmar: ${dataset.name}`} value={name} onChange={(e) => setName(e.target.value)} />
      </ActionForm>
    </details>
  )
}

export function Invitations() {
  const { dataset } = useOutletContext()
  const [created, setCreated] = useState(null)
  const [kind, setKind] = useState('single')
  const shared = useResource(`/datasets/${dataset.id}/invitations`)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  async function revoke(id) {
    setBusy(true)
    setError(null)
    try {
      await api.delete(`/invitations/${id}`)
      if (created?.invitation.id === id) setCreated(null)
      shared.reload()
      setMessage('La invitación fue revocada.')
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }
  const url = created
    ? `${window.location.origin}/formulario#token=${encodeURIComponent(created.token)}`
    : ''
  return (
    <>
      <PageTitle
        title="Invitaciones"
        description="Invita a titulados o empleadores, uno por uno o con un enlace compartido."
      />
      <div className="settings-row">
        <div>
          <h2>Crear un enlace</h2>
          <p>
            El individual admite un único envío; el compartido, varios hasta
            su máximo. Guárdalo ahora: se muestra una sola vez.
          </p>
          <p className="muted">
            El formulario pide consentimiento informado antes de la primera
            pregunta.
          </p>
        </div>
        <section className="panel padded">
          <ActionForm
            submit="Generar enlace"
            onSubmit={async (form) => {
              const result = await api.post(
                `/datasets/${dataset.id}/invitations`,
                {
                  expires_in_hours: Number(form.get('hours')),
                  survey_type: form.get('survey_type'),
                  ...(kind === 'shared' && { max_responses: Number(form.get('max')) }),
                },
              )
              setCreated(result.data)
              shared.reload()
              setMessage('')
            }}
          >
            <Select
              label="Encuesta"
              name="survey_type"
              defaultValue="titulados"
              options={[
                { value: 'titulados', label: 'Titulados' },
                { value: 'empleadores', label: 'Empleadores' },
              ]}
            />
            <Select
              label="Tipo de enlace"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              options={[
                { value: 'single', label: 'Individual (una respuesta)' },
                { value: 'shared', label: 'Compartido (varias respuestas)' },
              ]}
            />
            {kind === 'shared' && (
              <Field
                label="Máximo de respuestas"
                name="max"
                type="number"
                min={2}
                max={1000}
                defaultValue={50}
                required
              />
            )}
            <Field
              label="Validez en horas"
              name="hours"
              type="number"
              min={1}
              max={720}
              defaultValue={48}
              required
            />
          </ActionForm>
        </section>
      </div>
      {created && (
        <section className="panel padded">
          <h2>Invitación creada</h2>
          <p>
            Vence el {date(created.invitation.expires_at)}. Comparte el enlace
            solo con quienes deban responder.
          </p>
          <Field label="Enlace privado" value={url} readOnly />
          <div className="actions">
            <button
              className="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url)
                  setMessage('Enlace copiado.')
                } catch {
                  setMessage('Selecciona y copia el enlace del campo anterior.')
                }
              }}
            >
              Copiar enlace
            </button>
            <button className="button danger" disabled={busy} onClick={() => revoke(created.invitation.id)}>
              {busy ? 'Revocando…' : 'Revocar invitación'}
            </button>
          </div>
        </section>
      )}
      <Resource resource={shared}>
        {shared.data?.data.length > 0 && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Enlaces compartidos</h2>
            </div>
            <Table headers={['Encuesta', 'Respuestas', 'Vence', '']}>
              {shared.data.data.map((i) => (
                <tr key={i.id}>
                  <td>{surveyLabels[i.survey_type]}</td>
                  <td>{number(i.responses_count)} de {number(i.max_responses)}</td>
                  <td>{date(i.expires_at)}</td>
                  <td>
                    {i.revoked_at ? 'Revocado' : (
                      <button className="button small danger" disabled={busy} onClick={() => revoke(i.id)}>
                        Revocar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </section>
        )}
      </Resource>
      <ErrorNotice error={error} />
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </>
  )
}

const guideSteps = [
  ['Recolectar', 'Se suben archivos (Excel, CSV o PDF) o se envía el formulario a titulados y empleadores.', 'Las dos fuentes alimentan el mismo estudio. El archivo original se guarda sin cambios.'],
  ['Asignar columnas', 'El sistema reconoce qué pregunta es cada columna. Las que no reconoce las asignas tú o las marcas «No analizar».', 'Ninguna columna queda fuera sin una decisión.'],
  ['Asignar respuestas', 'Las respuestas escritas distinto a las opciones («Trabajo», «Sí.») se muestran con cuántas veces aparecen y eliges a qué opción corresponden.', 'Sin este paso esas respuestas no contarían. Lo asignado se sugiere en el siguiente archivo.'],
  ['Limpiar e incorporar', 'Cada respuesta queda como válida, vacía o «no corresponde». Se avisa de personas repetidas entre archivo y formulario.', 'Los porcentajes se calculan solo sobre respuestas válidas y sin contar dos veces a nadie.'],
  ['Analizar', 'Resultados muestra cada pregunta con su gráfico, y los cruces entre dos preguntas con chi cuadrado. Indicadores las relaciona con ARCUSUR.', 'Todo se recalcula al llegar más respuestas, sin rehacer gráficos.'],
]

export function Help() {
  return (
    <>
      <PageTitle
        title="Guía"
        description="Qué hace el sistema con los datos, cómo y por qué."
      />
      <section className="panel padded">
        <h2>Para qué sirve</h2>
        <p>
          Reúne las encuestas de titulados y empleadores de Ingeniería de Sistemas y las convierte en
          evidencia para el comité de acreditación. A diferencia de una planilla, sigue funcionando cuando
          llegan más respuestas: junta archivos y formulario, recuerda cómo se limpió cada dato y actualiza
          los resultados solo.
        </p>
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>El flujo de los datos, en 5 pasos</h2></div>
        <Table headers={['Paso', 'Qué se hace', 'Por qué']}>
          {guideSteps.map(([step, what, why], n) => (
            <tr key={step}>
              <td><strong>{n + 1}. {step}</strong></td>
              <td>{what}</td>
              <td>{why}</td>
            </tr>
          ))}
        </Table>
      </section>
      <section className="panel padded">
        <h2>Cómo leer los resultados</h2>
        <ul className="guide-list">
          <li><strong>Una pregunta a la vez</strong> para datos que se leen solos: edad, área de interés, intención de contratar.</li>
          <li><strong>Cruzar dos preguntas</strong> cuando la decisión depende de un grupo, por ejemplo la situación laboral y la satisfacción con la formación.</li>
          <li><strong>Base de cada gráfico:</strong> «20 respuestas válidas de 25» indica cuántas personas respondieron esa pregunta. Cada pregunta puede tener una base distinta.</li>
          <li><strong>Chi cuadrado:</strong> p menor que 0,05 indica asociación entre las dos preguntas, no que una cause la otra. Con pocos datos, el sistema avisa que no se puede concluir.</li>
          <li><strong>Origen:</strong> los resultados pueden verse con archivos y formulario juntos o por separado.</li>
        </ul>
      </section>
      <section className="panel padded">
        <h2>Palabras que usa el sistema</h2>
        <ul className="guide-list">
          <li><strong>Respuesta válida:</strong> coincide con una opción de la encuesta, directamente o por una asignación.</li>
          <li><strong>Sin respuesta:</strong> la persona dejó la pregunta en blanco. No cuenta en el porcentaje.</li>
          <li><strong>No corresponde:</strong> una pregunta que dependía de otra, por ejemplo el posgrado de quien no hizo posgrado. Tampoco cuenta en el porcentaje.</li>
          <li><strong>Excluida:</strong> la respuesta no entra en las estadísticas, pero se conserva y puede volver a incluirse.</li>
        </ul>
      </section>
    </>
  )
}
