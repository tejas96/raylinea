'use client';

import { Fragment } from 'react';
import type { SceneName } from '../_sections/hero/scene/files';
import { useMedia } from '../_ui/use-media';
import { HeaderMenu } from './HeaderMenu';
import { HeaderMenuSmall } from './HeaderMenuSmall';
import type { HeaderData } from './header-data';
import { LanguageMenu } from './LanguageMenu';

/** The same limit as in the styles of the header. */
const smallHeader = '(max-width: 920px), (max-height: 500px)';

type Props = { data: HeaderData; onScene?: (scene: SceneName) => void };

/** The dark bar with its panels, for a wide screen and for a phone. */
export function HeaderBar({ data, onScene }: Props) {
  const small = useMedia(smallHeader) ?? false;
  return (
    // The other bar shows after a turn of the screen, so what was open closes.
    <Fragment key={small ? 'small' : 'wide'}>
      <HeaderMenu data={data} onScene={onScene} />
      <LanguageMenu
        label={data.words.language}
        links={data.languages}
        current={data.locale}
        page={data.page}
      />
      <HeaderMenuSmall data={data} onScene={onScene} />
    </Fragment>
  );
}
