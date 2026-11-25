import { useEffect, useState } from 'react'
import { checkResponse, mutate } from './components/hook/useAccount'
import type { AccountState } from './components/hook/useAccount'

type Report = {
  id: number
  userId: number | null
  stationId: string | null
  description: string
  status: 'PENDING' | 'IN_REVIEW' | 'RESOLVED'
  createdAt: string
}

const statusLabels = { PENDING: 'Pendiente', IN_REVIEW: 'En revisión', RESOLVED: 'Resuelto' }

export default function AdminReportsPage({ accountState, onBack, onOpenStation }: { accountState: AccountState; onBack: () => void; onOpenStation: (id: string) => void }) {
  const [reports, setReports] = useState<Report[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [cursors, setCursors] = useState<number[]>([])

  useEffect(() => {
    if (accountState.isLoading) return
    if (accountState.account?.role !== 'ADMIN') return
    const controller = new AbortController()
    const cursor = cursors.at(-1)
    fetch(`/api/v1/admin/reports${cursor === undefined ? '' : `?beforeId=${cursor}`}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => { await checkResponse(response); return response.json() as Promise<Report[]> })
      .then(setReports)
      .catch((exception: unknown) => { if (!controller.signal.aborted) setError(exception instanceof Error ? exception.message : 'No se pudieron cargar los reportes.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [accountState.isLoading, accountState.account?.role, cursors])

  const update = async (id: number, status: Report['status']) => {
    setBusyId(id)
    setError('')
    try {
      await mutate(`/api/v1/admin/reports/${id}/status`, 'PUT', JSON.stringify({ status }), 'application/json')
      setReports((current) => current.map((report) => report.id === id ? { ...report, status } : report))
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'No se pudo actualizar el reporte.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="app-shell">
      <nav className="account-page-nav"><button className="button button-outline" onClick={onBack}>Volver</button></nav>
      <h1>Reportes</h1>
      {accountState.isLoading ? <p>Cargando cuenta...</p> : accountState.account?.role !== 'ADMIN' ? <p>Esta sección está reservada a administradores.</p> : (
        <>
          <p>Reportes ordenados del más reciente al más antiguo.</p>
          {loading && <p>Cargando reportes...</p>}
          {error && <p role="alert">{error}</p>}
          {!loading && !error && reports.length === 0 && <p>No hay reportes.</p>}
          <div className="report-list">
            {reports.map((report) => (
              <article className="detail-section" key={report.id}>
                <h2>Reporte #{report.id}</h2>
                <p>{new Date(report.createdAt).toLocaleString('es-ES')}</p>
                <p>Autor: {report.userId === null ? 'Cuenta eliminada' : `Usuario #${report.userId}`}</p>
                <p>Estación: {report.stationId ? <button className="button button-outline" onClick={() => onOpenStation(report.stationId!)}>{report.stationId}</button> : 'No asociada o eliminada'}</p>
                <p className="report-description">{report.description}</p>
                <label>Estado{' '}
                  <select value={report.status} disabled={busyId !== null} onChange={(event) => void update(report.id, event.target.value as Report['status'])}>
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              </article>
            ))}
          </div>
          <div className="map-actions">
            <button className="button button-outline" disabled={loading || cursors.length === 0} onClick={() => { setLoading(true); setCursors((current) => current.slice(0, -1)) }}>Anteriores</button>
            <button className="button button-outline" disabled={loading || reports.length < 50} onClick={() => { setLoading(true); setCursors((current) => [...current, reports[reports.length - 1].id]) }}>Más antiguos</button>
          </div>
        </>
      )}
    </main>
  )
}
