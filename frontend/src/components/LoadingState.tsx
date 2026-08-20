export function LoadingState({ label = 'Loading data...' }: { label?: string }) {
  return <div className="state-box loading-state">{label}</div>;
}
