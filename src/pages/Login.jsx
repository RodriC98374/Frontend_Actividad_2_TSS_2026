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
      {/* La foto del campus se coloca como fondo de este bloque cuando la carrera la entregue. */}
      <section className="login-b-photo" aria-label="Carrera de Ingeniería de Sistemas">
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
          <div className="login-b-logos" aria-label="Instituciones">
            <img src="/brand/umss.webp" alt="Universidad Mayor de San Simón" height="88" />
            <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" height="88" />
          </div>
        </div>
      </section>
    </main>
  )
}
