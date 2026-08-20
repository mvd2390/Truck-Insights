export function ErrorState({ message }: { message: string }) {
  return (
    <div className="state-box error-state">
      <strong>Backend connection issue</strong>
      <span>{message}</span>
    </div>
  );
}
