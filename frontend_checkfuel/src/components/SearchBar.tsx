type SearchBarProps = {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label className="search-field" aria-label="Buscar estaciones">
      <span aria-hidden="true">⌕</span>
      <input
        type="search"
        value={value}
        placeholder="Buscar marca, municipio o direccion"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
