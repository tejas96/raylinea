/**
 * **The head of every paper of the company**, as a customer gets it: always dark on white, whatever the
 * screen looks like. All of it are facts.
 */
export interface LetterheadProps {
  /** A fact — the company's own name. */
  readonly name: string;
  /** The address of the picture. */
  readonly logo?: string;
  /** The company's colour: one line under the head. */
  readonly colour?: string;
  readonly address?: readonly string[];
  /** Tax and company numbers, each with its name: "GSTIN 27…". */
  readonly numbers?: readonly { readonly name: string; readonly value: string }[];
  /** Phone, email and website. */
  readonly contacts?: readonly string[];
  /** A fact — what the company wrote about itself. */
  readonly about?: string;
}
