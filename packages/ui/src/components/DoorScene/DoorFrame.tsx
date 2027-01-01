import { Wordmark } from '../Wordmark';
import { DoorScene } from './DoorScene';
import type { DoorFrameProps } from './DoorScene.types';

/**
 * A page of a person who is not in yet: the logo, one short form at the start, and the line that is the
 * ground. It goes on as a house with the sun over it: beside the form in a wide window, under it on a
 * phone when the form leaves the room. The ground always lies under the form, however long that is.
 */
export function DoorFrame({ children, foot, hasPanel }: DoorFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col overflow-hidden bg-background">
      <main className="relative flex flex-1 flex-col lg:min-h-[77dvh] lg:flex-none lg:ps-[6.7vw] lg:pt-14 lg:pb-12">
        <div className="relative z-1 max-lg:px-page-narrow max-lg:pt-6 md:max-lg:px-page">
          <Wordmark size={28} />
          <div className="w-full max-w-85 pt-16 lg:pt-[11dvh]">{children}</div>
        </div>
        <div className="rl-door-room">
          <div className="rl-door-size">
            <div className="rl-door-place max-w-160">
              <DoorScene hasPanel={hasPanel} />
            </div>
          </div>
        </div>
      </main>
      <footer className="flex min-h-touch items-center px-page-narrow pt-4 pb-[max(var(--sp-4),env(safe-area-inset-bottom))] md:px-page lg:flex-1 lg:items-end lg:ps-[6.7vw] lg:pb-12 [&>*]:-ms-3">
        {foot}
      </footer>
    </div>
  );
}
