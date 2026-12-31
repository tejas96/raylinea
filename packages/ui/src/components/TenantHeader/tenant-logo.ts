/** A logo prop that is a URL string rather than a ready node. */
export function isLogoUrl(logo: unknown): logo is string {
  return typeof logo === 'string' && logo.length > 0;
}
