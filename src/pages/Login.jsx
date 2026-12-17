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
    <main className="login-b">
      <section className="login-b-photo">
        <div className="login-b-logos-tile">
          <img src="/brand/umss.webp" alt="Universidad Mayor de San Simón" />
          <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" />
        </div>
        <div className="login-b-intro">
          <h2>Seguimiento a titulados y empleadores</h2>
          <p>Las encuestas de la carrera, limpias y reunidas como evidencia para la autoevaluación ARCUSUR.</p>
        </div>
        {/* Vista ilustrativa del sistema: muestra qué produce, sin cifras reales. */}
        <figure className="login-b-preview" aria-hidden="true">
          <div className="pv-card pv-back">
            <span className="pv-title">Indicadores ARCUSUR</span>
            {[['I3.3', 'Con datos', 'ok'], ['I3.4', 'Con datos', 'ok'], ['I3.11', 'Parcial', 'mid'], ['I3.13', 'Con datos', 'ok']].map(([code, state, tone]) => (
              <div className="pv-row" key={code}><b>{code}</b><i /><em className={tone}>{state}</em></div>
            ))}
          </div>
          <div className="pv-card pv-front">
            <span className="pv-title">Situación laboral</span>
            {[78, 62, 41, 24].map((w) => <div className="pv-bar" key={w}><i style={{ width: `${w}%` }} /></div>)}
            <div className="pv-stack"><i style={{ flexBasis: '22%' }} /><i style={{ flexBasis: '38%' }} /><i style={{ flexBasis: '25%' }} /><i style={{ flexBasis: '15%' }} /></div>
          </div>
        </figure>
        <div className="login-b-caption">
          <span>Universidad Mayor de San Simón · Facultad de Ciencias y Tecnología</span>
          <strong>Carrera de Ingeniería de Sistemas</strong>
        </div>
      </section>
      <section className="login-b-main">
        <div className="login-b-box">
          <div className="login-b-brand">
            <img src="/brand/acredi.png" alt="" width="56" height="56" />
            <div>
              <strong>ACREDI</strong>
              <span>Seguimiento a titulados y empleadores</span>
            </div>
          </div>
          <h1>Iniciar sesión</h1>
          {expired && (
            <div className="notice" role="status">
              Tu sesión venció. Inicia sesión nuevamente.
            </div>
          )}
          <ActionForm
            protectChanges={false}
            submit="Ingresar"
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
          <p className="login-b-help">
            Si necesitas una cuenta o recuperar el acceso, comunícate con quien administra el sistema.
            Cierra sesión al terminar si usas un equipo compartido.
          </p>
        </div>
      </section>
    </main>
  )
}
