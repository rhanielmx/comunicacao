export default function LibraryLoading() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-live="polite">
      <div className="flex flex-col gap-2">
        <div className="h-3 w-32 rounded-sm bg-fill-2" />
        <div className="h-9 w-48 rounded-sm bg-fill-2" />
        <div className="h-4 w-64 rounded-sm bg-fill-1" />
      </div>
      <div className="grid grid-cols-1 gap-3 rounded-md border border-divider bg-surface p-4 sm:grid-cols-2 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className="h-3 w-24 rounded-sm bg-fill-2" />
            <div className="h-11 w-full rounded-md bg-fill-1" />
          </div>
        ))}
      </div>
      <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-md border border-divider bg-surface">
        <span
          aria-hidden="true"
          className="size-8 animate-spin rounded-full border-2 border-divider border-t-focus"
        />
        <p className="text-small text-text-muted">Carregando biblioteca…</p>
      </div>
      <span className="sr-only">Carregando arquivos.</span>
    </div>
  );
}
