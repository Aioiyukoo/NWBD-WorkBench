export function TextArea({ max, value, onChange, error, ...rest }: { max?: number; error?: boolean } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const len = String(value ?? '').length
  return (
    <div className={`input input--textarea ${error ? 'is-error' : ''}`}>
      <textarea value={value} onChange={onChange} maxLength={max} {...rest} />
      {max && (
        <span className="input__count num">
          {len}/{max}
        </span>
      )}
    </div>
  )
}
