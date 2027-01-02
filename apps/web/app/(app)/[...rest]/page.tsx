import { notFound } from 'next/navigation';

/** An address with no page, inside the frame: the menu then leads on. */
export default function NoPage() {
  notFound();
}
