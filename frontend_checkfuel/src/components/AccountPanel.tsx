import { useState } from 'react'
import type { SubmitEvent } from 'react'
import type { AccountState } from './hook/useAccount'
import { StatusPanel } from './StatusPanel'

type AccountPanelProps = {
  accountState: AccountState
  onOpenStation: (stationId: string) => void
  onOpenAccount?: (mode: 'login' | 'register') => void
  pageMode?: 'login' | 'register'
  onSignedIn?: () => void
  onOpenSettings?: () => void
  onOpenReports?: () => void
}

export function AccountPanel({ accountState, onOpenStation, onOpenAccount, pageMode, onSignedIn, onOpenSettings, onOpenReports }: AccountPanelProps) {
  const { account, favoriteIds, isLoading, isBusy, error, signIn, signOut } = accountState
  const [localMode, setMode] = useState<'login' | 'register'>('login')
  const mode = pageMode ?? localMode
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await signIn(email, password, mode === 'register' ? displayName : undefined)) {
      setPassword('')
      onSignedIn?.()
    }
  }

  return (
    <section className={pageMode ? 'account-page-panel' : 'account-panel app-shell'} aria-label="Mi cuenta">
      {isLoading ? <p>Cargando cuenta...</p> : account ? (
        <>
          <div className="account-actions">
            <span><strong>{account.displayName}</strong> · {account.email}</span>
            {account.role === 'ADMIN' && onOpenReports && <button className="button button-outline" type="button" onClick={onOpenReports}>Administrar reportes</button>}
            {onOpenSettings && <button className="button button-outline" type="button" onClick={onOpenSettings}>Ajustes</button>}
            <button className="button button-outline" disabled={isBusy} onClick={() => void signOut()}>Cerrar sesión</button>
          </div>
          <details>
            <summary>Mis favoritos ({favoriteIds.length})</summary>
            <div className="account-actions">
              {favoriteIds.length === 0 && <p>Guarda estaciones con la estrella del listado o desde su página de detalle.</p>}
              {favoriteIds.map((stationId) => (
                <button className="button button-outline" key={stationId} onClick={() => onOpenStation(stationId)}>
                  Gasolinera {stationId}
                </button>
              ))}
            </div>
          </details>
        </>
      ) : (
        <>
          <div className="account-actions account-access-actions">
            {onOpenSettings && <button className="button button-outline" type="button" onClick={onOpenSettings}>Ajustes</button>}
            <button className="button button-outline" disabled={isBusy} aria-pressed={pageMode ? mode === 'login' : undefined} onClick={() => onOpenAccount ? onOpenAccount('login') : setMode('login')}>Iniciar sesión</button>
            <button className="button button-dark" disabled={isBusy} aria-pressed={pageMode ? mode === 'register' : undefined} onClick={() => onOpenAccount ? onOpenAccount('register') : setMode('register')}>Crear cuenta</button>
          </div>
          {pageMode && (
            <form className="account-form" onSubmit={(event) => void submit(event)}>
              <h2>{mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
              {mode === 'register' && (
                <label>Nombre
                  <input autoComplete="nickname" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={100} />
                </label>
              )}
              <label>Correo electrónico
                <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={255} />
              </label>
              <label>Contraseña
                <input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password}
                  onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'register' ? 12 : undefined} maxLength={72} />
              </label>
              {mode === 'register' && <small>Entre 12 y 72 caracteres; máximo 72 bytes si utilizas símbolos o acentos.</small>}
              <button className="button button-dark" disabled={isBusy}>{isBusy ? 'Procesando...' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}</button>
            </form>
          )}
        </>
      )}
      {error && <StatusPanel message={error} isError />}
    </section>
  )
}
