import { languages } from '../../i18n/catalog';
import { defaultLocale } from '../../routing/links';

export const dynamic = 'force-static';

// A part of the Caddyfile, not a page: the language packs are the one list of published locales.
// Each locale gets its casing and trailing slash fixed in one redirect.
export function GET() {
  const rules = languages('Home')
    .filter(({ code }) => code !== defaultLocale)
    .map(
      ({ code }) => `@${code} {
	path_regexp ${code} (?i)^/${code}((?:/[a-z0-9_-]+)*)/*$
	not path_regexp ^/${code}(?:/[A-Za-z0-9_-]+)*$
}
redir @${code} /${code}{re.${code}.1}{http.request.orig_uri.prefixed_query} 308
`,
    );
  return new Response(rules.join('\n'));
}
