import type { ReactNode } from 'react';

export interface SettingRowProps {
  /** The setting, or a thing with a name of its own: a device. */
  readonly name: ReactNode;
  /** What is set now, or what the setting does. */
  readonly about?: ReactNode;
  /** A face, a logo: what is set, as a picture. */
  readonly mark?: ReactNode;
  /** What changes it. It goes under the words where there is no room beside them. */
  readonly children?: ReactNode;
}

/** One setting on a line: its name, what it is now, and at the end what changes it. */
export function SettingRow({ name, about, mark, children }: SettingRowProps) {
  return (
    <div className="flex min-w-0 items-center gap-4 border-0 border-b border-solid border-border py-4 last:border-b-0">
      {mark}
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-44 flex-1 flex-col gap-0.5 text-sm">
          <span className="font-medium text-foreground">{name}</span>
          {about === undefined ? null : (
            <span className="text-pretty text-muted-foreground [overflow-wrap:anywhere]">
              {about}
            </span>
          )}
        </div>
        {children === undefined ? null : (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
    </div>
  );
}
