import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { mutate } from './hook/useAccount'

export function ReportForm({ stationId }: { stationId?: string }) {
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!description.trim()) return
    setBusy(true)
    setMessage('')
    try {
      await mutate('/api/v1/reports', 'POST', JSON.stringify({ description: description.trim(), stationId: stationId || null }), 'application/json')
      setDescription('')
      setMessage('Reporte enviado. Gracias por avisarnos.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo enviar el reporte.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="report-form-container">
      <summary>{stationId ? 'Reportar un problema con esta estación' : 'Reportar un problema de la aplicación'}</summary>
      <form className="account-form" onSubmit={(event) => void submit(event)}>
        <label>Describe el problema
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={2000} rows={4} />
        </label>
        <button className="button button-dark" disabled={busy || !description.trim()}>{busy ? 'Enviando...' : 'Enviar reporte'}</button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  )
}
