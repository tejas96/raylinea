import { redirect } from 'next/navigation';

/** The studio's bare address opens the proposals. */
export default function RootPage() {
  redirect('/proposals');
}
