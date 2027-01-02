'use client';
import { CrashPage } from '../../features/shell/broken';

export default function PageError({ reset }: { reset: () => void }) {
  return <CrashPage onRetry={reset} />;
}
