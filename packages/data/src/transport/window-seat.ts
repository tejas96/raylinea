/** Who the window shows, as each call leaves. The React adapter is what knows it. */
export interface ShownSeat {
  /** The member that the page was drawn for; `null` for a visitor, or a person in no company. */
  readonly memberId: () => string | null;
  /** The server refused a call, because the session went on to another member. `isWrite`: an act of the person. */
  readonly onMoved: (isWrite: boolean) => void;
  /** The mark of what the member may do now, as each answer carries it. */
  readonly onRights: (mark: string) => void;
}

export const NOBODY_SHOWN: ShownSeat = {
  memberId: () => null,
  onMoved: () => undefined,
  onRights: () => undefined,
};
