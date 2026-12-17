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
    <main className="login-c">
      <section className="login-c-intro">
        <div className="login-c-logos">
          <img src="/brand/umss.png" alt="Universidad Mayor de San Simón" />
          <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" />
        </div>
        <div className="login-c-text">
          <h1>Seguimiento a titulados y empleadores</h1>
          <p>Encuestas de la carrera, limpias y reunidas como evidencia para la autoevaluación ARCUSUR.</p>
          <ul>
            <li><strong>Dos fuentes</strong> Archivos de Excel o PDF y formulario en línea.</li>
            <li><strong>Datos revisados</strong> Cada respuesta asignada y sin duplicados.</li>
            <li><strong>Evidencia</strong> Resultados e indicadores para el comité.</li>
          </ul>
        </div>
        <p className="login-c-foot">Universidad Mayor de San Simón · Facultad de Ciencias y Tecnología</p>
      </section>
      <section className="login-c-side">
        <div className="login-c-card">
          <div className="login-c-brand">
            <img src="/brand/acredi.png" alt="" width="48" height="48" />
            <div>
              <strong>ACREDI</strong>
              <span>Acceso para el comité y la carrera</span>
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
          <p className="login-c-help">
            Si necesitas una cuenta o recuperar el acceso, comunícate con quien administra el sistema.
            Cierra sesión al terminar si usas un equipo compartido.
          </p>
        </div>
      </section>
    </main>
  )
}
