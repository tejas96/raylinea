import { defaultLocale } from '../../routing/links';
import { DocumentShell } from '../_document-shell';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DocumentShell locale={defaultLocale}>{children}</DocumentShell>;
}
