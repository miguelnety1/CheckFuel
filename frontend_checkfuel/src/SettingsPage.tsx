import { useState } from 'react'
import type { SubmitEvent } from 'react'
import type { AccountState } from './components/hook/useAccount'
import { StatusPanel } from './components/StatusPanel'

type SettingsPageProps = {
  accountState: AccountState
  theme: 'light' | 'dark'
  onThemeChange: (theme: 'light' | 'dark') => void
  onBack: () => void
  onSignIn: () => void
}

export default function SettingsPage({ accountState, theme, onThemeChange, onBack, onSignIn }: SettingsPageProps) {
  const { account, isLoading, isBusy, error, updateAccount, deleteAccount, signOut } = accountState
  const [email, setEmail] = useState(account?.email ?? '')
  const [displayName, setDisplayName] = useState(account?.displayName ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [message, setMessage] = useState('')

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    if (await updateAccount(email, displayName, currentPassword, newPassword)) {
      setCurrentPassword('')
      setNewPassword('')
      setMessage('Cuenta actualizada. Inicia sesión de nuevo con tus credenciales.')
    }
  }

  const remove = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    if (await deleteAccount(deletePassword)) {
      setDeletePassword('')
      setConfirmDelete(false)
      setMessage('Tu cuenta y tus favoritos se han eliminado.')
    }
  }

  return (
    <main className="app-shell account-page">
      <nav className="account-page-nav" aria-label="Navegación">
        <strong>CheckFuel</strong>
        <button className="button button-outline" type="button" onClick={onBack}>Volver a las estaciones</button>
      </nav>
      <div className="account-page-content">
        <p className="eyebrow">Preferencias</p>
        <h1>Ajustes</h1>
        <section className="account-form" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Apariencia</h2>
          <label>Tema
            <select className="filter-select" value={theme} onChange={(event) => onThemeChange(event.target.value as 'light' | 'dark')}>
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
            </select>
          </label>
          <small>Se guarda en este navegador.</small>
        </section>
        {message && <div role="status"><StatusPanel message={message} /></div>}
        {error && <div role="alert"><StatusPanel message={error} isError /></div>}
        {isLoading ? <p>Cargando cuenta...</p> : account ? (
          <>
            <form className="account-form" onSubmit={(event) => void save(event)}>
              <h2>Datos de la cuenta</h2>
              <fieldset className="settings-fields" disabled={isBusy}>
                <label>Nombre<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" required maxLength={100} /></label>
                <label>Correo electrónico<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required maxLength={255} /></label>
                <label>Contraseña actual<input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required maxLength={72} /></label>
                <label>Nueva contraseña (opcional)<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={12} maxLength={72} /></label>
                <small>Entre 12 y 72 caracteres, máximo 72 bytes UTF-8. Deja el campo vacío para mantener la contraseña actual. Al guardar se cerrarán todas tus sesiones.</small>
                <button className="button button-dark" type="submit">{isBusy ? 'Procesando...' : 'Guardar cambios'}</button>
              </fieldset>
            </form>
            <section className="account-form" aria-label="Sesión y eliminación de cuenta">
              <h2>Tu cuenta</h2>
              <button className="button button-outline" disabled={isBusy} onClick={() => void signOut()}>Cerrar sesión</button>
              <button className="button button-danger" disabled={isBusy} onClick={() => setConfirmDelete(!confirmDelete)}>Eliminar cuenta</button>
              {confirmDelete && (
                <form className="settings-fields" onSubmit={(event) => void remove(event)}>
                  <p>Se eliminarán permanentemente tu cuenta y todos tus favoritos. Esta acción no se puede deshacer.</p>
                  <label>Confirma tu contraseña<input type="password" autoComplete="current-password" required maxLength={72} disabled={isBusy} value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} /></label>
                  <button className="button button-danger" disabled={isBusy} type="submit">Eliminar mi cuenta definitivamente</button>
                  <button className="button button-outline" disabled={isBusy} type="button" onClick={() => { setConfirmDelete(false); setDeletePassword('') }}>Cancelar</button>
                </form>
              )}
            </section>
          </>
        ) : <button className="button button-dark" onClick={onSignIn}>Iniciar sesión</button>}
      </div>
    </main>
  )
}
