import { Hero } from './_sections/hero/Hero';

export default function Home({ locale }: { locale: string }) {
  return (
    <main id="main">
      <Hero locale={locale} />
    </main>
  );
}
