import { useConfirmDiscard } from '@/context/unsaved.js'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/auth.js'
import { Icon, ErrorNotice } from '@/components/ui.jsx'

export default function Layout() {
  const confirmDiscard = useConfirmDiscard()
  const { user, logout } = useAuth()
  const [menu, setMenu] = useState(false)
  // En PC el menú lateral se puede plegar a una franja de iconos; se recuerda en este navegador.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('acredi.nav') === 'collapsed')
  function toggleCollapsed() {
    setCollapsed((old) => {
      localStorage.setItem('acredi.nav', old ? 'expanded' : 'collapsed')
      return !old
    })
  }
  const [error, setError] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const navigate = useNavigate()
  async function leave() {
    if (!confirmDiscard()) return
    setLeaving(true)
    try {
      await logout()
      navigate('/ingresar')
    } catch (e) {
      setError(e)
    } finally {
      setLeaving(false)
    }
  }
  const role = user.can_view_contacts ? 'Administración con contactos' : 'Administración'
  return (
    <div className={`app-shell institutional ${collapsed ? 'nav-collapsed' : ''}`}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header className="app-header">
        <NavLink to="/estudios" className="app-header-brand">
          <img src="/brand/acredi.png" alt="" width="30" height="30" />
          <strong>ACREDI</strong>
          <span>Ingeniería de Sistemas · UMSS</span>
        </NavLink>
        <button
          className="button menu-toggle"
          aria-expanded={menu}
          aria-controls="navigation"
          onClick={() => setMenu(!menu)}
        >
          <Icon name="menu" />
          Menú
        </button>
        <div className="app-header-user">
          <span className="who"><strong>{user.name}</strong><small>{role}</small></span>
          <span className="initial" aria-hidden="true">{user.name?.[0] || 'A'}</span>
          <button onClick={leave} disabled={leaving}>
            {leaving ? 'Cerrando…' : 'Cerrar sesión'}
          </button>
        </div>
      </header>
      <div className="app-frame">
        <nav id="navigation" className={`side-nav ${menu ? 'is-open' : ''}`} aria-label="Navegación principal">
          <button
            type="button"
            className="side-nav-toggle"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            title={collapsed ? 'Mostrar nombres del menú' : 'Plegar el menú'}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
            <span>{collapsed ? 'Mostrar menú' : 'Plegar menú'}</span>
          </button>
          <div className="side-nav-links" onClick={() => setMenu(false)}>
            <p>Trabajo</p>
            <NavLink to="/estudios" title="Estudios"><Icon name="studies" /><span>Estudios</span></NavLink>
            <NavLink to="/importaciones" title="Archivos importados"><Icon name="upload" /><span>Archivos importados</span></NavLink>
            <p>Ayuda</p>
            <NavLink to="/ayuda" title="Guía del flujo"><Icon name="help" /><span>Guía del flujo</span></NavLink>
          </div>
          <div className="side-nav-foot">
            <img src="/brand/ingenieria-sistemas.png" alt="Carrera de Ingeniería de Sistemas" />
            Universidad Mayor de San Simón
          </div>
        </nav>
        {menu && <button type="button" className="side-nav-backdrop" aria-label="Cerrar el menú" onClick={() => setMenu(false)} />}
        <main id="contenido" className="sheet">
          <ErrorNotice error={error} />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
