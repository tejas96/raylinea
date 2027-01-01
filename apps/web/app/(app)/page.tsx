import { redirect } from 'next/navigation';

/** The start of the app is the person's own page until the day's page is there. */
export default function StartPage() {
  redirect('/me');
}
