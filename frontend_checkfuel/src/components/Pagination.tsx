type PaginationProps = {
  currentPage: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
}

export function Pagination({ currentPage, pageSize, totalItems, onPageChange }: PaginationProps) {
  if (totalItems === 0) {
    return null
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const firstItem = (currentPage - 1) * pageSize + 1
  const lastItem = Math.min(currentPage * pageSize, totalItems)

  return (
    <nav className="pagination-bar" aria-label="Paginacion de estaciones">
      <span className="pagination-summary">
        {firstItem}-{lastItem} de {totalItems} estaciones
      </span>
      <div className="pagination-actions">
        <button
          className="button button-outline icon-action"
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        >
          <span aria-hidden="true">&lt;</span>
          <span>Anterior</span>
        </button>
        <button
          className="button button-outline icon-action"
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        >
          <span>Siguiente</span>
          <span aria-hidden="true">&gt;</span>
        </button>
      </div>
    </nav>
  )
}
