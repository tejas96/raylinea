/** What a step worked out on this device, as the step after it reads it: it changes nothing there. */
export type StepRead<T> =
  /** The design holds nothing of it. */
  | { readonly kind: 'none' }
  | { readonly kind: 'making' }
  | { readonly kind: 'failed'; readonly retry: () => void }
  /** `coming`: a change since is still worked out, and `value` is what stood before it. */
  | { readonly kind: 'made'; readonly value: T; readonly coming: boolean };
