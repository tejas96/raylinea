/** The frame's own shape while nobody knows yet who looks: no words, and nothing that moves as it fills. */
export function AppFrameWait() {
  return (
    <div aria-busy="true" className="flex min-h-dvh bg-sidebar max-lg:bg-card">
      <div className="w-sidebar shrink-0 max-lg:hidden" />
      <div className="min-w-0 flex-1 lg:py-2 lg:pe-2">
        <div className="h-full rounded-page border-solid border-border bg-card lg:border lg:shadow-xs" />
      </div>
    </div>
  );
}
