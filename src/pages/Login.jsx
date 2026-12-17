import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/auth.js'
import { ActionForm, Field, Loading } from '@/components/ui.jsx'

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const { user, expired, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const target = location.state?.from || '/estudios'
  if (loading) return <Loading />
  if (user) return <Navigate to={target} replace />
  return (
    <main className="login-shell">
      <section className="login-story">
        <div className="login-logos">
          <img src="/brand/umss.png" alt="Universidad Mayor de San Simón" />
          <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" />
        </div>
        <div>
          <h1>
            De las respuestas <br />a la evidencia.
          </h1>
          <p>Encuestas a titulados y empleadores, revisadas y listas para la acreditación.</p>
          <ol className="login-journey" aria-label="Flujo de trabajo">
            <li><span>01</span><strong>Reúne las respuestas</strong></li>
            <li><span>02</span><strong>Revisa con criterio</strong></li>
            <li><span>03</span><strong>Convierte datos en evidencia</strong></li>
          </ol>
        </div>
        <small>Universidad Mayor de San Simón · Facultad de Ciencias y Tecnología</small>
      </section>
      <section className="login-panel">
        <div className="login-form">
          <div className="login-card-brand">
            <img src="/brand/acredi.png" alt="" width="44" height="44" />
            <div>
              <strong>ACREDI</strong>
              <span>Seguimiento académico</span>
            </div>
          </div>
          <h2>Iniciar sesión</h2>
          {expired && (
            <div className="notice" role="status">
              Tu sesión venció. Inicia sesión nuevamente.
            </div>
          )}
          <ActionForm
            protectChanges={false}
            submit="Iniciar sesión"
            onSubmit={async (form) => {
              await login(form.get('email').trim(), form.get('password'))
              navigate(target, { replace: true })
            }}
          >
            <Field
              label="Correo electrónico"
              name="email"
              type="email"
              autoComplete="username"
              required
              placeholder="nombre@umss.edu.bo"
            />
            <Field label="Contraseña">
              {(id) => <div className="password-control">
                <input id={id} name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required placeholder="Tu contraseña" />
                <button type="button" aria-controls={id} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ocultar' : 'Mostrar'}</button>
              </div>}
            </Field>
          </ActionForm>
          <p className="session-note">¿Sin acceso? Comunícate con quien administra el sistema.</p>
        </div>
      </section>
    </main>
  )
}
