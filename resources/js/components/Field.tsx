import { type InputHTMLAttributes, useId } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export default function Field({ label, error, hint, ...props }: FieldProps) {
  const id = useId();
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className="feather-sm block min-h-11 w-full border border-input bg-card px-3.5 py-2 text-base aria-invalid:border-danger"
        {...props}
      />
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted-foreground'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
