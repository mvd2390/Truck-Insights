interface FormStatusProps {
  error: string | null;
  success: string | null;
}

export function FormStatus({ error, success }: FormStatusProps) {
  if (!error && !success) return null;
  return <div className={error ? 'form-status error' : 'form-status success'}>{error ?? success}</div>;
}
