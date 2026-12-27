import {
  type ComponentProps,
  type HTMLInputTypeAttribute,
  type ReactNode,
  useId,
  useState,
} from 'react';

type BaseProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  wrapperClassName?: string;
  labelClassName?: string;
  className?: string;
};

type FieldProps = BaseProps &
  (
    | { type: 'password'; showPassword?: boolean }
    | {
        type?: Exclude<HTMLInputTypeAttribute, 'password'>;
        showPassword?: never;
      }
  );

export default function Field({
  label,
  error,
  hint,
  type = 'text',
  showPassword = false,
  wrapperClassName = '',
  labelClassName = '',
  className = '',
  id: customId,
  ...props
}: FieldProps) {
  const autoId = useId();
  const id = customId ?? autoId;
  const note = error ?? hint;
  const [visible, setVisible] = useState(false);
  const canToggle = type === 'password' && showPassword;

  return (
    <div className={wrapperClassName}>
      <label
        htmlFor={id}
        className={`mb-1.5 block text-sm font-medium ${labelClassName}`}
      >
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={canToggle && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`feather-sm block min-h-11 w-full border border-input bg-card px-3.5 py-2 text-base aria-invalid:border-danger ${canToggle ? 'pr-12' : ''} ${className}`}
        />
        {canToggle && (
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            disabled={props.disabled}
            aria-controls={id}
            aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <EyeIcon off={visible} />
          </button>
        )}
      </div>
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

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}
