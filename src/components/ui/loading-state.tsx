type LoadingStateProps = {
  label: string;
};

/** Fallback de `loading.tsx`: indicador discreto e uma frase curta. */
export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      className="flex min-h-[420px] flex-col items-center justify-center gap-3"
      role="status"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-2 border-divider border-t-focus"
      />
      <p className="text-small text-text-muted">{label}</p>
    </div>
  );
}
