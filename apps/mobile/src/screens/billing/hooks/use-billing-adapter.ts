import type { BillingHomeAdapter } from '@raylinea/data/react';
import { SETTINGS_SEGMENT } from '@raylinea/domain';
import { useNavigation } from '@react-navigation/native';
import { Linking } from 'react-native';

/**
 * The phone's half of billing's ways out: a gateway page opens in the system browser — the
 * product never takes a payment itself — the plans open on their own route
 * and `All usage` on the usage row's page. A link the browser
 * refuses changes nothing, and the page refetches when the app comes back.
 */
export function useBillingAdapter(): BillingHomeAdapter & { readonly toUsage: () => void } {
  const navigation = useNavigation();
  return {
    openExternal: (url) => void Linking.openURL(url).catch(() => undefined),
    toPlans: () => navigation.navigate('BillingPlans'),
    toUsage: () => navigation.navigate('SettingsRow', { segment: SETTINGS_SEGMENT.usage }),
  };
}
