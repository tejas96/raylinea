/** Keys as a keyboard prints them. A picture for the eye: what they do is said by what they stand beside. */
export function Keys({ of }: { of: readonly string[] }) {
  return (
    <span dir="ltr" aria-hidden="true" className="inline-flex shrink-0 gap-1">
      {of.map((key) => (
        <kbd
          key={key}
          className="grid h-5 min-w-5 place-items-center rounded-xs bg-card px-1 font-sans text-xs text-muted-foreground shadow-xs ring ring-border"
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
