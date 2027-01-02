import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { AvatarProps } from '../Avatar/Avatar.types';
import type { ListMore } from '../Button/Button.types';
import type { MenuItem } from '../Menu/Menu.types';

/** One thing that somebody has to do: what, why, how long it waits, and the act that settles it. */
export interface WorkLine {
  readonly key: string;
  // biome-ignore lint/plugin/copy-prop-type: a fact — what a person wrote
  readonly title: string;
  /** Opens it. Without one the title is plain words. */
  readonly open?: { readonly href: string; readonly onOpen: () => void };
  /** Why, or from whom. */
  readonly about?: ReactNode;
  /** How much was written to it. */
  readonly comments?: { readonly count: number; readonly label: TranslatedText };
  /** A circle to tick it off. Without `onChange` it only shows how it stands. */
  readonly tick?: {
    readonly isDone: boolean;
    readonly label: TranslatedText;
    readonly onChange?: (isDone: boolean) => void;
  };
  /** How long, or when. Late is red, and the words say by how much. */
  readonly when?: { readonly said: string; readonly isLate?: boolean };
  /** Whose it is, where that is somebody else. */
  readonly who?: Pick<AvatarProps, 'name' | 'hue' | 'photo'>;
  readonly act?: {
    readonly label: TranslatedText;
    readonly onPress: () => void;
    readonly isOut?: boolean;
  };
  readonly more?: { readonly label: TranslatedText; readonly items: MenuItem[] };
}

export interface WorkGroup {
  readonly key: string;
  /** Without a name the lines stand alone. */
  readonly name?: TranslatedText;
  /** All of the group, also those that are not drawn. */
  readonly count?: number;
  readonly lines: readonly WorkLine[];
  readonly more?: ListMore & { readonly label: TranslatedText };
}

/** A person and one fact about them: how much waits for them, since when they are away. */
export interface PersonLine extends Pick<AvatarProps, 'name' | 'hue' | 'photo'> {
  readonly key: string;
  readonly said: TranslatedText;
  readonly isLate?: boolean;
  readonly open?: { readonly href: string; readonly onOpen: () => void };
}

export interface PeopleListProps {
  readonly label: TranslatedText;
  readonly people: readonly PersonLine[];
}

/** **What is to be done, by when.** A line leaves as it is settled, and what is under it moves up. */
export interface WorkListProps {
  /** The list's spoken name. */
  readonly label: TranslatedText;
  readonly groups: readonly WorkGroup[];
}
