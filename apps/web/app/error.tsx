'use client';
import { CrashPage } from '../features/shell/broken';

export default function RootError({ reset }: { reset: () => void }) {
  return <CrashPage onRetry={reset} />;
}
