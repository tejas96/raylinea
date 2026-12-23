'use client';
import { useProjectBoardScreen } from '@raylinea/data/react';
import { projectBoardTopWords, projectBoardWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { LargeTitle, ProjectBoard, projectBoardActsOf, useFormat } from '@raylinea/ui';
import { notFound, useRouter } from 'next/navigation';
import { useRef } from 'react';
import { projectEarlyProofPath, projectPath } from '../shell';

/**
 * The Projects board on the web. Who uses it: the project manager and the owner,
 * at a desk between calls or on a phone's browser — they came to see what needs them and do it in
 * one tap, and to see where every job stands. What is read, searched, filtered and counted is
 * `useProjectBoardScreen`'s, the phone's too; the web's own parts are the router and the page.
 */
export function ProjectsBoardScreen() {
  const screen = useProjectBoardScreen();
  const { t, locale } = useI18n();
  const format = useFormat();
  const router = useRouter();
  const room = useRef<HTMLDivElement>(null);
  if (!screen.allowed) notFound();
  const words = projectBoardWords(t, format.pack, locale);
  const open = (projectId: string, ask: 'earlyProof' | null) =>
    router.push(ask === null ? projectPath(projectId) : projectEarlyProofPath(projectId));
  return (
    <div ref={room} tabIndex={-1} className="hg-shell-page hg-focus-target">
      <ProjectBoard
        {...projectBoardActsOf(screen, open)}
        head={<LargeTitle title={words.title} />}
        words={words}
        top={projectBoardTopWords(t)}
        openId={null}
        focusAfter={room}
      />
    </div>
  );
}
