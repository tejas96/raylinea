'use client';
import type { StudioTheme } from '@raylinea/studio-connect';
import { Pressable } from '@raylinea/ui';
import { useEffect, useRef, useState, useTransition } from 'react';
import { openDeal, readDeal, sendCompany } from './actions';
import { TEST_DEALS, TEST_PEOPLE, type TestDeal, type TestPerson } from './cards';
import { LEND_ANSWERS, type LendAnswer, useStudio } from './hooks/use-studio';
import './test-product.css';

/** The pages a product opens by address. */
const PAGES = ['/proposals', '/settings/catalog'] as const;

interface Choice<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly name: string }[];
  readonly onChange: (value: T) => void;
}

/** The words of this page are for a developer and in English alone, so it has no button of the product. */
function Act({ name, chosen, onPress }: { name: string; chosen?: boolean; onPress: () => void }) {
  return (
    <Pressable className="tp-act" accessibilityState={{ selected: chosen }} onPress={onPress}>
      {name}
    </Pressable>
  );
}

/** One question of the page: the answer that stands is the filled button. */
function Pick<T extends string>({ label, value, options, onChange }: Choice<T>) {
  return (
    <div className="tp-row">
      {label}
      {options.map((option) => (
        <Act
          key={option.value}
          chosen={option.value === value}
          name={option.name}
          onPress={() => onChange(option.value)}
        />
      ))}
    </div>
  );
}

const YES_NO = [
  { value: 'no', name: 'No' },
  { value: 'yes', name: 'Yes' },
] as const;
type YesNo = (typeof YES_NO)[number]['value'];

const THEMES: readonly StudioTheme[] = ['device', 'light', 'dark'];

/**
 * A bare product, for a developer: it sends its cards, lends a token and shows the studio through the plug.
 * It is opened at `127.0.0.1`, and the frame at `localhost`: two websites, as with a real product.
 */
export function TestProductScreen() {
  const place = useRef<HTMLDivElement>(null);
  const [studio, setStudio] = useState('');
  const [person, setPerson] = useState<TestPerson>('editor');
  const [deal, setDeal] = useState<TestDeal>('deal-1');
  const [answer, setAnswer] = useState<LendAnswer>('token');
  const [paused, setPaused] = useState<YesNo>('no');
  const [moved, setMoved] = useState<YesNo>('no');
  const [ownDefaults, setOwnDefaults] = useState<YesNo>('no');
  const [theme, setTheme] = useState<StudioTheme>('device');
  const [takesExits, setTakesExits] = useState<YesNo>('yes');
  const choices = {
    paused: paused === 'yes',
    moved: moved === 'yes',
    ownDefaults: ownDefaults === 'yes',
  };
  /* `visit` makes the same address a new page: a person who changed asks for their own token. */
  const [shown, setShown] = useState<{ path: string; visit: number } | null>(null);
  const [read, setRead] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => {
    const { protocol, port } = window.location;
    setStudio(`${protocol}//localhost:${port}`);
  }, []);
  const { said, close } = useStudio(place, {
    ...{ studio, shown, person, answer, theme, takesExits: takesExits === 'yes' },
    onLeft: () => setShown(null),
  });

  const ask = (act: () => Promise<void>) =>
    start(async () => {
      try {
        await act();
        setFailure(null);
      } catch (error) {
        setFailure(error instanceof Error ? error.message : String(error));
      }
    });
  const show = (pathOf: () => Promise<string>) =>
    ask(async () => {
      const path = await pathOf();
      setShown((last) => ({ path, visit: (last?.visit ?? 0) + 1 }));
    });
  const openPage = (path: string) =>
    show(async () => {
      await sendCompany(choices);
      return path;
    });

  return (
    <main className="tp-page">
      <div className="tp-rows">
        <Pick
          label="Person"
          value={person}
          options={TEST_PEOPLE.map(({ ref, name }) => ({ value: ref, name }))}
          onChange={setPerson}
        />
        <Pick
          label="Customer"
          value={deal}
          options={TEST_DEALS.map(({ ref, name }) => ({ value: ref, name }))}
          onChange={setDeal}
        />
        <Pick
          label="Token answer"
          value={answer}
          options={LEND_ANSWERS.map((value) => ({ value, name: value }))}
          onChange={setAnswer}
        />
        <Pick label="Company paused" value={paused} options={YES_NO} onChange={setPaused} />
        <Pick label="Site moved" value={moved} options={YES_NO} onChange={setMoved} />
        <Pick
          label="Own colour and proposal defaults"
          value={ownDefaults}
          options={YES_NO}
          onChange={setOwnDefaults}
        />
        <Pick
          label="Theme"
          value={theme}
          options={THEMES.map((value) => ({ value, name: value }))}
          onChange={setTheme}
        />
        <Pick
          label="Own page after ×"
          value={takesExits}
          options={YES_NO}
          onChange={setTakesExits}
        />
        <div className="tp-row">
          Open
          <Act name="The design" onPress={() => show(() => openDeal(deal, choices))} />
          {PAGES.map((path) => (
            <Act key={path} name={path} onPress={() => openPage(path)} />
          ))}
          {shown === null ? null : <Act name="Close it" onPress={close} />}
          {busy ? 'Waiting for the studio…' : null}
        </div>
        <div className="tp-row">
          Read back
          <Act
            name="What was made"
            onPress={() => ask(async () => setRead(await readDeal(deal)))}
          />
          {read === null ? null : <Act name="Hide it" onPress={() => setRead(null)} />}
        </div>
        {failure === null ? null : <p role="alert">{failure}</p>}
        {said.length === 0 ? null : <p className="tp-said">{said.join(' · ')}</p>}
      </div>
      {read === null ? null : <pre className="tp-read">{read}</pre>}
      <div ref={place} className="tp-frame" hidden={shown === null} />
    </main>
  );
}
