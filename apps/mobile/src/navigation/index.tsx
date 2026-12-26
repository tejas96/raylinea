import { useUpdateRequired } from '@raylinea/data/react';
import type { NavigationState } from '@react-navigation/native';
import { usePushRegistration } from '../push/usePushRegistration';
import { BillingDenialHost, PillHost, PillSlotProvider, UpdateRequired } from '../screens/shell';
import { linkingOptions } from './linking';
import { NavigationPhaseProvider } from './phase';
import { navigationRef } from './ref';
import { Navigation, reportUnhandledAction } from './root';
import { WayBack } from './way-back';

/**
 * The ONE thing App.tsx renders.
 *
 * Push registration is mounted HERE, once, for the same reason the phase provider is: a screen
 * that did it would bind and unbind as it came and went, and two screens doing it would race for
 * one token.
 *
 * Composing the provider here rather than in App.tsx means a caller cannot forget it — and
 * forgetting it would leave every guard reading the context default ('booting') forever,
 * which looks like a hung splash rather than a missing provider. The linking options ride
 * along for the same reason: the entry file neither knows nor can omit them.
 */
/**
 * Where the person is, kept outside the navigator: Android restarts the activity on a Light / Dark
 * change (`AndroidManifest.xml`), the navigator mounts again in the same JavaScript, and it opens
 * where they were instead of on Home.
 */
let kept: NavigationState | undefined;

export function AppNavigation() {
  usePushRegistration();
  const refusal = useUpdateRequired();
  /* In place of the navigator, not a route in it: the api answers this build nothing, so no door
     and no shell can work, and none may show behind it. */
  if (refusal !== null) return <UpdateRequired refusal={refusal} />;
  return (
    <NavigationPhaseProvider>
      {/* The one pill, over every page and under every sheet: a page in front claims it. */}
      <PillSlotProvider>
        <Navigation
          ref={navigationRef}
          linking={linkingOptions}
          initialState={kept}
          onStateChange={(state) => {
            kept = state;
          }}
          onUnhandledAction={reportUnhandledAction}
        />
        <WayBack />
        <PillHost />
      </PillSlotProvider>
      <BillingDenialHost />
    </NavigationPhaseProvider>
  );
}
