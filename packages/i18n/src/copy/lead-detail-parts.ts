/**
 * Lead Detail's cards: the qualify card (`packages/ui`'s `QualifyCardWords`), contacts and calling facts (`LeadContactsCardWords`) and the six
 * sections (`LeadSectionsWords`).
 */
import type { LeadDetail, TranslatedText } from '@raylinea/contracts';
import {
  type ContactRoleSeed,
  FILE_SUBJECT_RULES,
  LANGUAGES,
  type LeadActFailure,
  type LeadDetailSection,
  type LeadDetailView,
  type LeadSiteView,
  type QualifyChoiceQuestion,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { shownAsSent } from './assembled';
import {
  BUYING_TIMELINE_WORD,
  CONTACT_ROLE_SEED_WORD,
  DECISION_MAKER_WORD,
  QUALIFY_QUESTION_LABEL,
  ROOF_OWNERSHIP_WORD,
  ROOF_TYPE_WORD,
  SHADING_WORD,
} from './crm-vocabulary';
import { fileLimitsOf } from './file-refusal';
import { leadActFailureWords } from './lead-act-failure';
import { LEAD_DETAIL, leadDockWords, leadHeroWords } from './lead-detail';
import { type LeadSiteMarket, leadSiteFactWords } from './lead-site';
import { leadTaskTitle, type TaskTitleFacts } from './lead-task-title';
import { numberFieldWords } from './number-field';
import { FILE_PICK } from './project-sheets';
import { SHELL } from './shell';

type T = Translator['t'];

/** A contact's role as the lead holds it: a seeded one, a company's own as typed, or none. */
type ContactRole = { readonly seed: ContactRoleSeed | null; readonly text: string | null } | null;

/** A task as its title is said: its kind, or a custom task's own words. */

/* The three below are type aliases, not interfaces: `t` takes its values as a record, and only an
   alias carries the implicit index signature a record needs. */

/** A day and a time as the caller formats them on the tenant's clock. */
type DayAndTime = { readonly day: string; readonly time: string };

/** The booked visit as its line names it. */
type VisitLineFacts = DayAndTime & { readonly surveyor: string };

/** Who added a file, and the day, formatted on the tenant's clock. */
type FileLineFacts = { readonly name: string; readonly day: string };

const PARTS = {
  qualify: /*i18n*/ { id: 'Qualify' },
  answeredOf: /*i18n*/ { id: '{answered} of {total}' },
  notAsked: /*i18n*/ { id: 'Not asked yet' },
  saved: /*i18n*/ { id: 'Saved' },
  saving: /*i18n*/ { id: 'Saving…' },
  notSaved: /*i18n*/ { id: 'Not saved. Your other answers are kept.' },
  markQualified: /*i18n*/ { id: 'Mark qualified' },
  markQualifiedLine: /*i18n*/ { id: 'The answers inform. You decide.' },
  contacts: /*i18n*/ { id: 'Contacts · {count}' },
  addContact: /*i18n*/ { id: 'Add a contact' },
  primary: /*i18n*/ { id: 'Primary' },
  callWho: /*i18n*/ { id: 'Call {who}' },
  editWho: /*i18n*/ { id: 'Edit {who}' },
  makePrimary: /*i18n*/ { id: 'Make {who} the primary contact' },
  makingPrimary: /*i18n*/ { id: 'Making primary…' },
  doNotCall: /*i18n*/ { id: 'Do not call' },
  doNotCallHint: /*i18n*/ { id: 'No one is offered a call to this customer.' },
  language: /*i18n*/ { id: 'Language' },
  languageUnset: /*i18n*/ { id: 'Not set' },
  tabsLabel: /*i18n*/ { id: 'Lead sections' },
  site: /*i18n*/ { id: 'Site' },
  siteGap: /*i18n*/ { id: 'Confirmed when a visit is booked' },
  confirmed: /*i18n*/ { id: 'Confirmed' },
  reschedule: /*i18n*/ { id: 'Reschedule a no-show' },
  confirmation: /*i18n*/ { id: 'Copy the confirmation' },
  proposals: /*i18n*/ { id: '{count, plural, one {# proposal} other {# proposals}}' },
  noProposal: /*i18n*/ { id: 'No proposal yet' },
  proposalsLine: /*i18n*/ { id: 'A proposal is made from a design.' },
  noFiles: /*i18n*/ { id: 'No files yet' },
  filesLine: /*i18n*/ {
    id: 'Keep the bill, roof photos and ID here. The project won from this lead shows them too.',
  },
  fileLine: /*i18n*/ { id: 'Added by {name} · {day}' },
  addingFile: /*i18n*/ { id: 'Adding {name}' },
  fileNotAdded: /*i18n*/ { id: '{name} was not added to the lead.' },
  fileNotOpened: /*i18n*/ { id: 'The file did not open. Try again.' },
  fileTooLarge: /*i18n*/ { id: '{name} is too large. A lead takes files up to {size} MB.' },
  fileTypeNotTaken: /*i18n*/ { id: '{name} can’t be added. A lead takes {types} files.' },
  chooseAnother: /*i18n*/ { id: 'Choose another file' },
  loadingFiles: /*i18n*/ { id: 'Loading the files' },
  filesFailed: /*i18n*/ { id: 'Couldn’t load the files' },
  noTasks: /*i18n*/ { id: 'No open tasks' },
  addCallBack: /*i18n*/ { id: 'Add a call-back' },
  overdue: /*i18n*/ { id: 'Overdue' },
  done: /*i18n*/ { id: 'Done' },
  markDone: /*i18n*/ { id: 'Mark “{task}” done' },
  reopenTask: /*i18n*/ { id: 'Reopen “{task}”' },
  due: /*i18n*/ { id: 'Due {day}, {time}' },
  visitLine: /*i18n*/ { id: '{day}, {time} · {surveyor}' },
} as const;

const SECTION: Record<LeadDetailSection, MessageRef> = {
  timeline: /*i18n*/ { id: 'Timeline' },
  site: PARTS.site,
  designs: /*i18n*/ { id: 'Designs' },
  proposals: /*i18n*/ { id: 'Proposals' },
  tasks: /*i18n*/ { id: 'Tasks' },
  files: /*i18n*/ { id: 'Files' },
};

const CHOICE_WORD: { readonly [Q in QualifyChoiceQuestion]: Readonly<Record<string, MessageRef>> } =
  {
    roofOwnership: ROOF_OWNERSHIP_WORD,
    roofType: ROOF_TYPE_WORD,
    shading: SHADING_WORD,
    timeline: BUYING_TIMELINE_WORD,
    decisionMaker: DECISION_MAKER_WORD,
  };

/** `QualifyCard`'s words. An answer a newer server has learned is shown as sent. */
export function qualifyCardWords(t: T) {
  return {
    title: t(PARTS.qualify),
    count: (answered: number, total: number) => t(PARTS.answeredOf, { answered, total }),
    question: {
      monthlyBill: t(QUALIFY_QUESTION_LABEL.monthlyBill),
      roofOwnership: t(QUALIFY_QUESTION_LABEL.roofOwnership),
      roofType: t(QUALIFY_QUESTION_LABEL.roofType),
      shading: t(QUALIFY_QUESTION_LABEL.shading),
      timeline: t(QUALIFY_QUESTION_LABEL.timeline),
      decisionMaker: t(QUALIFY_QUESTION_LABEL.decisionMaker),
    },
    choice: (question: QualifyChoiceQuestion, value: string): TranslatedText => {
      const message = CHOICE_WORD[question][value];
      return message === undefined ? shownAsSent(value) : t(message);
    },
    notAsked: t(PARTS.notAsked),
    saved: t(PARTS.saved),
    saving: t(PARTS.saving),
    notSaved: t(PARTS.notSaved),
    retry: t(SHELL.tryAgain),
    billField: numberFieldWords(t),
    markQualified: t(PARTS.markQualified),
    markQualifiedLine: t(PARTS.markQualifiedLine),
  };
}

/** A contact's role label: a seeded one in the catalog's words, a company's own as typed. */
export function contactRoleWord(t: T, role: ContactRole): TranslatedText | null {
  if (role === null) return null;
  if (role.seed !== null) return t(CONTACT_ROLE_SEED_WORD[role.seed]);
  return role.text === null ? null : shownAsSent(role.text);
}

/** `LeadContactsCard`'s words, and the language list by each language's own name. */
export function leadContactsWords(t: T) {
  return {
    title: (count: number) => t(PARTS.contacts, { count }),
    add: t(PARTS.addContact),
    primary: t(PARTS.primary),
    noName: t(LEAD_DETAIL.noName),
    call: (who: string) => t(PARTS.callWho, { who }),
    edit: (who: string) => t(PARTS.editWho, { who }),
    makePrimary: (who: string) => t(PARTS.makePrimary, { who }),
    makingPrimary: t(PARTS.makingPrimary),
    doNotCall: t(PARTS.doNotCall),
    doNotCallHint: t(PARTS.doNotCallHint),
    language: t(PARTS.language),
    languageUnset: t(PARTS.languageUnset),
    close: t(SHELL.close),
  };
}

/** The UI languages as the language field lists them, each by its own name. */
export function contactLanguageOptions(): { value: string; label: string }[] {
  return Object.entries(LANGUAGES).map(([code, facts]) => ({ value: code, label: facts.endonym }));
}

/** `LeadSections`' words, with the day and time formatters the caller holds for the tenant. */
export function leadSectionsWords(t: T) {
  return {
    tabs: {
      timeline: t(SECTION.timeline),
      site: t(SECTION.site),
      designs: t(SECTION.designs),
      proposals: t(SECTION.proposals),
      tasks: t(SECTION.tasks),
      files: t(SECTION.files),
    },
    tabsLabel: t(PARTS.tabsLabel),
    site: t(PARTS.site),
    siteGap: t(PARTS.siteGap),
    confirmed: t(PARTS.confirmed),
    reschedule: t(PARTS.reschedule),
    confirmation: t(PARTS.confirmation),
    proposals: (count: number) => t(PARTS.proposals, { count }),
    noProposal: t(PARTS.noProposal),
    proposalsLine: t(PARTS.proposalsLine),
    noFiles: t(PARTS.noFiles),
    filesLine: t(PARTS.filesLine),
    addFile: t(FILE_PICK.title),
    addingFile: (name: string) => t(PARTS.addingFile, { name }),
    fileNotAdded: (name: string) => t(PARTS.fileNotAdded, { name }),
    fileNotOpened: t(PARTS.fileNotOpened),
    fileRefused: {
      'too-large': (name: string) =>
        t(PARTS.fileTooLarge, { name, size: fileLimitsOf(FILE_SUBJECT_RULES.lead).size }),
      'type-not-taken': (name: string) =>
        t(PARTS.fileTypeNotTaken, { name, types: fileLimitsOf(FILE_SUBJECT_RULES.lead).types }),
    },
    chooseAnother: t(PARTS.chooseAnother),
    loadingFiles: t(PARTS.loadingFiles),
    filesFailed: t(PARTS.filesFailed),
    filesFailedLine: t(SHELL.keepsFailing),
    retry: t(SHELL.tryAgain),
    noTasks: t(PARTS.noTasks),
    addCallBack: t(PARTS.addCallBack),
    overdue: t(PARTS.overdue),
    doneMark: t(PARTS.done),
    markDone: (task: TranslatedText) => t(PARTS.markDone, { task }),
    reopen: (task: TranslatedText) => t(PARTS.reopenTask, { task }),
  };
}

/** "Due Fri 14 Nov, 11:30" — the day and time as the caller formats them on the tenant's clock. */
export function leadTaskDue(t: T, when: DayAndTime) {
  return t(PARTS.due, when);
}

/** "Fri 14 Nov, 10:00 · Rajesh Jadhav" — the booked visit, as the Site section names it. */
export function leadVisitLine(t: T, visit: VisitLineFacts) {
  return t(PARTS.visitLine, visit);
}

/**
 * `LeadDetailCards`' words: the contacts card's and the sections', the languages by their own
 * names, the site's facts, and how a role, a task, its due time, the booked visit and an act that
 * came back undone are said.
 */
export function leadDetailCardsWords(t: T, market: LeadSiteMarket) {
  return {
    siteFacts: (site: LeadSiteView) => leadSiteFactWords(t, market, site),
    contacts: leadContactsWords(t),
    sections: leadSectionsWords(t),
    languages: contactLanguageOptions(),
    role: (role: ContactRole) => contactRoleWord(t, role),
    taskTitle: (task: TaskTitleFacts) => leadTaskTitle(t, task),
    taskDue: (when: DayAndTime) => leadTaskDue(t, when),
    visitLine: (visit: VisitLineFacts) => leadVisitLine(t, visit),
    fileLine: (file: FileLineFacts) => t(PARTS.fileLine, file),
    failure: (failed: LeadActFailure) => leadActFailureWords(t, failed),
  };
}

/**
 * `LeadWorkCards`' words for this lead: the hero's, chosen by its stage, deal, referrer, parked
 * state, failed tries and owner; the dock's and the qualify card's; and how an act that came back
 * undone is said. `day` formats the wake day on the tenant's clock.
 */
export function leadWorkCardsWords(
  t: T,
  { lead, cameFrom }: Pick<LeadDetail, 'lead' | 'cameFrom'>,
  { marks }: Pick<LeadDetailView, 'marks'>,
  day: (date: string) => string,
) {
  return {
    hero: leadHeroWords(t, {
      stage: lead.stage,
      segment: lead.segment,
      source: lead.source,
      cameFrom: cameFrom?.name ?? null,
      state: lead.state,
      wakeDay: marks.wakeOn === null ? null : day(marks.wakeOn),
      triesWithoutAnswer: marks.triesWithoutAnswer,
      ownerName: lead.owner?.name ?? null,
    }),
    dock: leadDockWords(t),
    qualify: qualifyCardWords(t),
    failure: (failed: LeadActFailure) => leadActFailureWords(t, failed),
  };
}

export { leadTaskTitle } from './lead-task-title';
