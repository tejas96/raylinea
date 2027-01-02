'use client';
import { useT } from '@raylinea/i18n/react';
import { useToast, whenSpare } from '@raylinea/ui';
import { type ComponentType, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Over {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * **What opens over a page comes after the page.** Its code is fetched in the first quiet moment, or when
 * somebody opens it before that, so no page is heavier for it. Once there it stays, and closes with its own
 * motion. Every panel, dialog and palette that a page opens goes through here.
 */
export function later<Props extends Over>(
  load: () => Promise<ComponentType<Props>>,
): ComponentType<Props> {
  let there: ComponentType<Props> | null = null;
  const fetchIt = async () => {
    there ??= await load();
    return there;
  };
  return function Later(props: Props) {
    const t = useT();
    const { say } = useToast();
    const [Part, setPart] = useState<ComponentType<Props> | null>(() => there);
    const isWanted = props.open && Part === null;
    const giveUp = () => {
      props.onClose();
      say({ tone: 'danger', title: t('shell.offlineGo') });
    };
    const now = useRef(giveUp);
    useLayoutEffect(() => {
      now.current = giveUp;
    });
    useEffect(() => whenSpare(() => void fetchIt().catch(() => undefined)), []);
    useEffect(() => {
      if (!isWanted) return;
      fetchIt().then(
        (part) => setPart(() => part),
        () => now.current(),
      );
    }, [isWanted]);
    return Part === null ? null : <Part {...props} />;
  };
}
