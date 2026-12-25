import { languages } from '../../i18n/catalog';
import { defaultLocale } from '../../routing/links';
import { DocumentShell } from '../_document-shell';

export const dynamicParams = false;

export function generateStaticParams() {
  return languages('Home')
    .filter(({ code }) => code !== defaultLocale)
    .map(({ code }) => ({ locale: code }));
}

export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}) {
  return <DocumentShell locale={(await params).locale}>{children}</DocumentShell>;
}
