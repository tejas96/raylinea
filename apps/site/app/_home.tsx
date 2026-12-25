import { language } from '../i18n/catalog';

export default function Home({ locale }: { locale: string }) {
  const { translate } = language(locale, 'Home');
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <h1 className="text-5xl">{translate('Home.greeting')}</h1>
    </main>
  );
}
