# Fixes after the review of step 1A (1 Jan 2027)

All eight are accepted. Paths under `apps/api/src/`.

1. **An invite outlives the right of the sender.** `modules/team/invitation.admin.repository.ts`, `team.service.ts`. In `byToken` and the locked read of `accept`: the inviter is still on, and the invite's role is within the inviter's rights of now. `switchOff` revokes the open invites of that person. A switched-off person never comes back by an invite of their own.
2. **A reset link survives the changes that should end it.** `team.service.ts` makeResetLink, `auth/accounts.admin.repository.ts`, `profile.service.ts`. Count memberships on and off. Delete the person's `password_reset` rows on: login changed, joined or made a company, role or owner changed.
3. **Acting as a teammate can make one's own promotion last.** `common/auth/session-reader.ts`, `team.service.ts`. While acting, `team.manage`, `role.manage` and `company.edit` stay only if the own role has them too; `giveRole` and `makeResetLink` refuse the own member behind the mask.
4. **A former employer gets the new email and phone.** `profile.admin.repository.ts`. Update and log only where the membership is on; refresh name, email and phone when it is switched on again or joined again. `erase` also cleans the invitation rows.
5. **Keeping the company while the erase job runs loses the files.** `company.service.ts`. Refuse to keep it once the day has passed; the job locks the company first.
6. **Notices do not hide money.** `modules/notice/notice.service.ts`. One shared `withoutMoney`, used by log, notices, history, export.
7. **A repeated download job never says "ready".** `company-download.service.ts`. Skip only the building; write the event unless it is there.
8. **`role.manage` can un-hide pages of the own role.** `role.service.ts`. Refuse to give back a page that is hidden from the actor.

Look for the same pattern elsewhere before you close each one.

Two small ones from my own look at step 1B:

9. **English in Germany prints "31. March 2027".** The long date mixes the German dot with an English month. In English it is "31 March 2027".
10. **Left out of the packs:** the base rate for late interest (Germany 2.02 % since 1 January 2027) and the fee for the seller on UPI. Both come with the invoice step (4A): facts sections 2 and 8.
