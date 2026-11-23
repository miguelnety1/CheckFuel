import { AccountPanel } from './components/AccountPanel'
import type { AccountState } from './components/hook/useAccount'

type AccountPageProps = {
  accountState: AccountState
  mode: 'login' | 'register'
  onModeChange: (mode: 'login' | 'register') => void
  onBack: () => void
  onOpenStation: (stationId: string) => void
}

export default function AccountPage({ accountState, mode, onModeChange, onBack, onOpenStation }: AccountPageProps) {
  return (
    <main className="app-shell account-page">
      <nav className="account-page-nav" aria-label="Navegación">
        <strong>CheckFuel</strong>
        <button className="button button-outline" type="button" onClick={onBack}>Volver a las estaciones</button>
      </nav>
      <div className="account-page-content">
        <p className="eyebrow">Tu cuenta CheckFuel</p>
        <h1>{accountState.account ? 'Mi cuenta' : mode === 'register' ? 'Tus estaciones, siempre a mano' : 'Te damos la bienvenida'}</h1>
        <p className="account-page-description">Accede a tu cuenta para guardar tus gasolineras favoritas y consultarlas cuando las necesites.</p>
        <AccountPanel accountState={accountState} onOpenStation={onOpenStation} pageMode={mode}
          onOpenAccount={onModeChange} onSignedIn={onBack} />
      </div>
    </main>
  )
}
