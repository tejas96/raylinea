import { LeadsPage } from '../../../features/leads';
import { firstPage } from '../../../lib/first-page';

/** As this person last looked at them; a phone that nobody chose on starts with the list. */
export default async function Leads() {
  const { leadLook, isPhone } = await firstPage();
  return <LeadsPage start={leadLook ?? (isPhone ? 'list' : 'board')} />;
}
