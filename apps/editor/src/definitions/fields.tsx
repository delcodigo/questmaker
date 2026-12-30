interface FieldProps<T> {
  label: string;
  value: T;
  onChange(value: T): void;
}

export function TextCell({ label, value, onChange }: FieldProps<string>) {
  return (
    <input aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
  );
}

export function CheckCell({ label, value, onChange }: FieldProps<boolean>) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={value}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}
