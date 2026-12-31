'use client';
import { customerUnknownWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { NamelessPage } from './components/LinkOffPage';
import './customer-link.css';

/** No link has this address, or none yet: paper may be given out before its proposal is shared. */
export function LinkUnknownScreen() {
  const words = customerUnknownWords(useTranslate());
  return <NamelessPage scene="search" title={words.title} line={words.line} />;
}
