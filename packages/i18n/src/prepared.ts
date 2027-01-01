import type { CompiledMessage } from '@eloqnt/icu-minify/format';

/** A text as the word tool prepares it: the app reads no ICU. */
export type Message = CompiledMessage;

/** One word of one language. Where its translation is missing, the English stands there, marked. */
export type Line = Message | { readonly en: Message };

/** Every word of one language, by name: the one file an app loads for it. */
export type PreparedWords = Readonly<Record<string, Line>>;

/** A language's file as it comes when asked for alone. Some bundlers hand it over only as `default`. */
export type WordModule =
  | { readonly words: PreparedWords }
  | { readonly default: { readonly words: PreparedWords } };
