import { useUnsavedChanges } from '@/context/unsaved.js'
import { useEffect, useState } from 'react'
import { api } from '@/services/api.js'
import {
  ActionForm,
  Brand,
  Empty,
  ErrorNotice,
  Loading,
  PageTitle,
} from '@/components/ui.jsx'
import { ValueInput } from '@/components/SurveyControls.jsx'
import { captureAnswers, captureSteps, consistencyError, isCaptureFieldRequired, isCaptureFieldVisible, rangeError, clearInvitationFragment } from '@/utils/survey.js'

export default function Capture() {
  const [token] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1)).get('token'),
  )
  const [schema, setSchema] = useState(null)
  const [error, setError] = useState(null)
  const [values, setValues] = useState({})
  const [step, setStep] = useState(0)
  // Consentimiento informado: se acepta antes de ver la primera pregunta.
  const [accepted, setAccepted] = useState(false)
  const [sent, setSent] = useState(null)
  // La misma clave en los reintentos evita guardar dos veces la misma respuesta.
  const [submissionKey] = useState(() => crypto.randomUUID())
  const markDirty = useUnsavedChanges()
  useEffect(() => { markDirty(!sent && Object.keys(values).length > 0) }, [values, sent, markDirty])
  const [reload, setReload] = useState(0)
  useEffect(() => {
    // The invitation is sent only in the Authorization header and kept in memory.
    clearInvitationFragment()
    if (!token) return
    const controller = new AbortController()
    api
      .get('/capture/schema', { token, signal: controller.signal })
      .then((result) => setSchema(result.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e)
      })
    return () => controller.abort()
  }, [token, reload])
  function setValue(id, value) {
    setValues((old) => {
      const next = { ...old, [id]: value }
      if (id === 'X07' && value?.includes('por_definir'))
        next.X07 = old.X07?.includes('por_definir')
          ? value.filter((v) => v !== 'por_definir')
          : ['por_definir']
      return next
    })
  }
  const employer = schema?.survey_type === 'empleadores'
  const steps = captureSteps(schema?.survey_type, schema?.fields || [])
  const groups = steps.map((s) => s.title)
  const fields = steps[step].fields.filter((f) => isCaptureFieldVisible(f.id, values))
  async function submit() {
    const required = fields.filter((f) =>
      isCaptureFieldRequired(f.id, values, schema.required_fields),
    )
    for (const field of required)
      if (
        values[field.id] == null ||
        values[field.id] === '' ||
        (Array.isArray(values[field.id]) && !values[field.id].length)
      )
        throw new Error(`Responde «${field.label}».`)
    for (const field of fields) {
      const message = rangeError(field, values[field.id])
      if (message) throw new Error(message)
    }
    if (step === 0 && values.X02 && values.X01 && values.X02 < values.X01)
      throw new Error('El año de titulación no puede preceder al de egreso.')
    const contradiction = step === 1 && consistencyError(captureAnswers(schema.fields, values))
    if (contradiction) throw new Error(contradiction)
    if (step < 2) {
      setStep(step + 1)
      window.scrollTo({ top: 0 })
      return
    }
    const answers = captureAnswers(schema.fields, values)
    const { data } = await api.post(
      '/capture/submissions',
      { consent: true, answers, ...(schema.shared && { submission_key: submissionKey }) },
      { token },
    )
    setSent(data)
  }
  return (
    <main className="capture-shell">
      <header>
        <Brand />
        <span className="muted">Formulario por invitación</span>
      </header>
      {!token ? (
        <Empty title="Se necesita una invitación">
          Abre el enlace privado que te compartió la persona responsable del
          estudio. Si ya lo abriste y recargaste la página, vuelve a usar el
          enlace original.
        </Empty>
      ) : error ? (
        <ErrorNotice
          error={error}
          retry={() => {
            setError(null)
            setReload((v) => v + 1)
          }}
        />
      ) : !schema ? (
        <Loading />
      ) : !sent && schema.full ? (
        <Empty title="Este enlace ya no admite respuestas">
          Alcanzó su máximo. Pide un enlace nuevo a la persona responsable del estudio.
        </Empty>
      ) : sent || schema.used ? (
        <Empty title="Tu respuesta fue recibida">
          Gracias por participar en el seguimiento académico. Tu respuesta quedó
          registrada.
        </Empty>
      ) : !accepted ? (
        <>
          <PageTitle
            title="Antes de empezar"
            description="Lee cómo se usarán tus respuestas."
          />
          <section className="panel padded consent">
            <ActionForm submit="Aceptar y comenzar" onSubmit={() => setAccepted(true)}>
              <p>
                Esta encuesta forma parte del estudio de seguimiento de la
                Carrera de Ingeniería de Sistemas de la Universidad Mayor de San
                Simón, que sirve como evidencia para su acreditación.
              </p>
              <ul>
                <li>Tu participación es voluntaria y puedes dejarla en cualquier momento.</li>
                <li>
                  Tus respuestas se usan solo con fines académicos y se informan
                  de forma agregada: ningún resultado identifica a una persona.
                </li>
                <li>
                  Los datos de contacto son opcionales. Si los das, se guardan
                  aparte y solo los ve personal autorizado.
                </li>
                <li>Solo son obligatorias las preguntas marcadas con *.</li>
              </ul>
              <label className="checkbox-row">
                <input type="checkbox" required />
                Leí esta información y acepto participar.
              </label>
            </ActionForm>
          </section>
        </>
      ) : (
        <>
          <PageTitle
            title={groups[step]}
            description={employer
              ? 'Tus respuestas ayudarán a mejorar la formación de Ingeniería de Sistemas.'
              : 'Tus respuestas ayudarán a comprender la trayectoria de los titulados.'}
          />
          {schema.provisional && (
            <div className="notice">
              Los campos con * son obligatorios. Puedes dejar las demás
              preguntas sin respuesta.
            </div>
          )}
          <ol className="capture-steps">
            {groups.map((g, index) => (
              <li
                key={g}
                className={step === index ? 'active' : ''}
                aria-current={step === index ? 'step' : undefined}
              >
                <span>{index + 1}</span>
                {g}
              </li>
            ))}
          </ol>
          <section className="panel padded">
            <ActionForm
              key={step}
              submit={step < 2 ? 'Continuar' : 'Enviar mi respuesta'}
              onSubmit={submit}
            >
              {fields.map((f) => (
                <div className="survey-question" key={f.id}>
                  <ValueInput
                    field={f}
                    value={values[f.id]}
                    onChange={(v) => setValue(f.id, v)}
                    required={isCaptureFieldRequired(
                      f.id,
                      values,
                      schema.required_fields,
                    )}
                  />
                </div>
              ))}
              {step === 2 && (
                <>
                  <p>
                    Los datos de contacto son opcionales y se guardan por
                    separado, con acceso solo para personal autorizado.
                  </p>
                  <label className="checkbox-row">
                    <input type="checkbox" required />
                    He revisado mis respuestas y quiero enviarlas.
                  </label>
                </>
              )}
              {step > 0 && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setStep(step - 1)}
                >
                  Volver al paso anterior
                </button>
              )}
            </ActionForm>
          </section>
        </>
      )}
      <footer className="app-footer">
        Universidad Mayor de San Simón · Seguimiento académico
      </footer>
    </main>
  )
}
