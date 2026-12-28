'use client';
import { useInstallerJobs } from '@raylinea/data/react';
import { installerJobWords, projectPackWords, projectToastWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { InstallerJob, installerJobActsOf, useFormat } from '@raylinea/ui';
import { useRef } from 'react';
import { openDirections } from '../../../lib/open-external';
import { pickProjectFile } from '../../../lib/pick-file';
import { ProjectToast } from '../../../lib/project-toast';
import { saveFile } from '../../../lib/save-file';

/**
 * The installer's job on their home: today's job, how to get in, the steps
 * with a photo each — the next one's *Photo and tick* — and nothing else, never a price. Drawn only when the home in force, or one
 * composed into it, is theirs.
 */
export function InstallerHome() {
  const { t, locale } = useI18n();
  const format = useFormat();
  const jobs = useInstallerJobs();
  const { project } = jobs;
  const frame = useRef<HTMLDivElement>(null);
  if (!jobs.shown) return null;
  const word = projectPackWords(format.pack, locale);
  return (
    <div ref={frame} tabIndex={-1} className="hg-focus-target">
      <InstallerJob
        read={jobs.read}
        jobId={jobs.jobId}
        onChoose={jobs.choose}
        site={project.read.kind === 'ready' ? project.read.value.project : null}
        words={installerJobWords(t, word)}
        {...installerJobActsOf(
          project,
          {
            photo: (place) => pickProjectFile(project, place),
            openFile: (file) => {
              const failed = () => project.say({ kind: 'fileNotOpened' });
              void project.fileLink(file.fileId).then((url) => saveFile(url, failed), failed);
            },
            call: (phoneE164) => window.location.assign(`tel:${phoneE164}`),
            directions: openDirections,
          },
          jobs.tickOncePhotographed,
        )}
      />
      <ProjectToast
        screen={project}
        words={projectToastWords(t, word, format.date)}
        focusAfter={frame}
      />
    </div>
  );
}
