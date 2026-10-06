type StatusPanelProps = {
  message: string
  isError?: boolean
}

export function StatusPanel({ message, isError = false }: StatusPanelProps) {
  return (
    <div className={`status-panel${isError ? ' error' : ''}`} role="status">
      {message}
    </div>
  )
}
