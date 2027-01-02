/** A number with the name its office gave it: "GSTIN 27…". */
export interface PaperNumber {
  readonly name: string;
  readonly value: string;
}

/**
 * **The head and the foot of every paper of the company**, as a customer gets it: always dark on white,
 * whatever the screen looks like. All of it are facts.
 */
export interface LetterheadProps {
  /** A fact — the company's own name. */
  readonly name: string;
  /** The address of the picture. */
  readonly logo?: string;
  /** The company's colour: one line under the head. */
  readonly colour?: string;
  readonly address?: readonly string[];
  /** Phone, email and website. */
  readonly contacts?: readonly string[];
  readonly numbers?: readonly PaperNumber[];
  /** What stands at the end of the sheet: the register, the directors, the tax number. */
  readonly foot?: readonly PaperNumber[];
  /** A fact — what the company wrote about itself. */
  readonly about?: string;
}
