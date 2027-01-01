'use client';
import {
  type ProposalTemplateScreen as ProposalDefaults,
  useLookOnly,
  useProposalTemplateScreen,
} from '@raylinea/data/react';
import {
  destinationLabel,
  documentDefaults,
  proposalBuilderLabels,
  proposalDefaultsCovers,
  proposalDefaultsPartWords,
  proposalDefaultsSampleCustomer,
  proposalDefaultsStanding,
  proposalDefaultsWords,
  proposalPhaseSheetWords,
  proposalStepWords,
  proposalTemplateWords,
  SHELL,
  settingsSavedToast,
  templateFieldRefusals,
  toastHostWords,
} from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { theme } from '@raylinea/theme';
import {
  defaultsPartsOf,
  type FocusHandle,
  PageTrail,
  ProposalTemplateOverlays,
  ProposalTemplateSettings,
  ToastHost,
  useFormat,
  useOwnWidth,
  useSavedMoment,
  useToasts,
} from '@raylinea/ui';
import { useGuardedMove, useLeaveGuard } from '@raylinea/ui/web';
import { notFound, useRouter } from 'next/navigation';
import { useRef } from 'react';
import { useStudioHost } from '../host/studio-host';
import { openImagePicker, useImageFile } from '../host/use-image-file';
import { PaymentPlanEditor } from '../payment-terms';
import { useDefaultsSample } from './hooks/use-defaults-sample';
import '../lib/focus-ground.css';
import './proposal-template.css';

/**
 * Proposal defaults behind `More` on the web: what
 * every new proposal starts with, set on the builder's own parts beside the real page. A focus
 * screen — it has the whole window, with its breadcrumb back to Settings. What it draws is
 * `useProposalTemplateScreen`'s, the phone's too; the page body is `ProposalTemplateSettings`. The
 * web's own parts are the phase editor's panel, the plan editor, the image chooser, the confirms
 * and the leave guard. Only a person whose presets open the row reaches it.
 */
export function ProposalTemplateScreen() {
  const { t } = useI18n();
  const { pack } = useFormat();
  const defaults = documentDefaults(t);
  const screen = useProposalTemplateScreen(defaults, defaults.trancheTemplates[0], {
    formats: pack,
    customer: proposalDefaultsSampleCustomer(t),
    newPart: proposalBuilderLabels(t).newPart,
  });
  if (!screen.allowed) notFound();
  return <DefaultsPage screen={screen} />;
}

function DefaultsPage({ screen }: { screen: ProposalDefaults }) {
  const { t } = useI18n();
  const { pack, date } = useFormat();
  const router = useRouter();
  const { paths, product } = useStudioHost();
  const guarded = useGuardedMove();
  const atRest = useLookOnly() !== null;
  const { page, overlays, held, plans, coverPhoto } = screen;
  /* A change held on the page, or in the plan editor opened over it: the ask that owns it answers. */
  const planChanged = plans.page.editor?.changed ?? false;
  useLeaveGuard(held || planChanged, planChanged ? plans.askLeave : screen.leave.ask);
  const toasts = useToasts();
  useSavedMoment(toasts.push, page.saving, page.saveFailure !== null, settingsSavedToast(t));
  const [room, width] = useOwnWidth<HTMLDivElement>();
  const title = useRef<FocusHandle>(null);
  const sample = useDefaultsSample(screen);
  const chooseFile = useImageFile(coverPhoto.choose);

  const words = proposalDefaultsWords(t);
  const shell = proposalTemplateWords(t);
  /* Without a settings page here the way back is the proposals, which these defaults are for. */
  const back = product?.settings ?? paths.proposals;
  const goBack = () => guarded(() => router.push(back));
  const toBranding = () => guarded(() => router.push(paths.branding));
  const refusal = templateFieldRefusals(t, page.refusals).termsError;

  return (
    <div ref={room} tabIndex={-1} className="hg-defaults-screen hg-focus-ground hg-focus-target">
      <ProposalTemplateSettings
        wide={width !== null && width >= theme.layout['bp-desktop']}
        words={words}
        shared={proposalStepWords(t)}
        read={page.read}
        part={screen.part}
        onPart={screen.choosePart}
        atRest={atRest}
        trail={
          <PageTrail
            trail={[
              {
                label: product === null ? destinationLabel(t, 'proposals') : words.settings,
                onOpen: goBack,
              },
            ]}
            here={words.title}
            label={words.trail}
          />
        }
        standing={proposalDefaultsStanding(
          t,
          { standing: page.standing, held },
          { date: (epochMs) => date(new Date(epochMs)) },
        )}
        sample={sample}
        {...defaultsPartsOf(screen.view, {
          words: proposalDefaultsPartWords(t, {
            owner: '',
            routingLabel: pack.bankRoutingLabel,
            printsBank: screen.view.pages.rows.some((row) => row.page === 'bank' && row.on),
          }),
          covers: proposalDefaultsCovers(t),
          edit: page.edit,
          photo: {
            picture: coverPhoto.picture,
            held: coverPhoto.held?.kind === 'own' ? coverPhoto.held : null,
            storing: coverPhoto.storing,
            refused: coverPhoto.refused,
            onChoose: () => openImagePicker(chooseFile),
          },
          onOpenBranding: toBranding,
          platformPhases: documentDefaults(t).phases,
          onEditPhase: overlays.editPhase,
          onDeletePhase: overlays.askDeletePhase,
          onAddPhase: overlays.addPhase,
          plans: plans.page.cards.inUse,
          changingPlan: plans.page.acting !== null,
          onPlan: (id) => plans.page.act(id, 'make-default'),
          onNewPlan: plans.add,
          plan: screen.plan,
          bank: page.bank,
          sample,
        })}
        saveFailed={page.saveFailure !== null}
        {...(refusal === undefined || !held ? {} : { refusal })}
        {...(held
          ? { act: { saving: page.saving, onSave: screen.save, onDiscard: page.discard } }
          : {})}
        onDone={goBack}
        previewOpen={overlays.previewOpen}
        onPreview={overlays.setPreview}
        titleRef={title}
        focusAfter={title}
      />
      <ToastHost
        toasts={toasts.toasts}
        onDismiss={toasts.dismiss}
        focusAfter={room}
        {...toastHostWords(t)}
      />
      <PaymentPlanEditor screen={plans} />
      <ProposalTemplateOverlays
        overlays={overlays}
        phaseWords={proposalPhaseSheetWords(t, { number: overlays.phaseNumber })}
        words={shell}
        leaveBody={words.leaveBody}
        closeLabel={t(SHELL.close)}
        leave={screen.leave}
      />
    </div>
  );
}
