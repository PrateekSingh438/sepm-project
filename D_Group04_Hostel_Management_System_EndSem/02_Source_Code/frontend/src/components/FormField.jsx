export default function FormField({ field, value, onChange, options }) {
  const shared = {
    name: field.name,
    required: field.required !== false,
    value: value ?? '',
    onChange,
    disabled: field.disabled,
  };
  const opts = options || field.options;
  return (
    <label className="field">
      <span>
        {field.label}
        {field.required !== false && (
          <span className="required" aria-label="required">
            {' '}
            *
          </span>
        )}
      </span>
      {opts ? (
        <select {...shared}>
          <option value="">
            {field.required === false ? 'All / not set' : 'Choose an option'}
          </option>
          {opts.map((x) => {
            const obj =
              typeof x === 'object' ? x : { value: x, label: String(x).replaceAll('_', ' ') };
            return (
              <option key={obj.value} value={obj.value}>
                {obj.label}
              </option>
            );
          })}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...shared} rows="3" placeholder={field.placeholder || ''} />
      ) : (
        <input
          {...shared}
          type={field.type || 'text'}
          min={field.min}
          max={field.max}
          step={field.step || (field.type === 'number' ? '1' : undefined)}
          minLength={field.minLength}
          autoComplete={field.type === 'password' ? 'new-password' : undefined}
          placeholder={field.placeholder || ''}
        />
      )}
      {field.hint && <small>{field.hint}</small>}
    </label>
  );
}
