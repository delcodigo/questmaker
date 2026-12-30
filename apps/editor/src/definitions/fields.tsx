import { useState } from "react";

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

/** Keeps what is being typed, such as "-", until it is a number. */
export function NumberCell({ label, value, onChange }: FieldProps<number>) {
  const [draft, setDraft] = useState<string>();
  return (
    <input
      inputMode="decimal"
      aria-label={label}
      value={draft ?? String(value)}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const number = Number(text);
        if (text.trim() !== "" && Number.isFinite(number)) onChange(number);
      }}
      onBlur={() => setDraft(undefined)}
    />
  );
}
