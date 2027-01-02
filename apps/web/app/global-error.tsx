'use client';
import '@raylinea/theme/tokens.css';
import '@raylinea/theme/base.css';
import '@raylinea/ui/styles.css';
import './globals.css';
import { WholeCrash } from '../features/shell/broken';

/** The app broke before it could draw anything, so this page brings its own everything. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return <WholeCrash onRetry={reset} />;
}
