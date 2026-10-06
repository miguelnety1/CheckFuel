type FilterOption = {
  value: string
  label: string
}

type FilterProps = {
  label: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
}

export function Filter({ label, value, options, onChange }: FilterProps) {
  return (
    <select
      className="filter-select"
      value={value}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value || option.label} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
