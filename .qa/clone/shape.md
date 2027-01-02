# Shape: the order of the parts, and the plan of part 1

Draft of 1 Jan 2027. **Nothing is built. Building starts when the owner says "start" in plain words.** The reference is closed to us now (account suspended), so each step that we did not see working is our own design. Such a place is marked *guess*.

## Order of the parts
1. Door and home · 2. Sell · 3. Do the job · 4. Money · 5. After the job · 6. Your team · 7. Extras.
The reason: each part stands on the one before it. Part 1 makes the records that all others use: person, company, membership, role, file, notice, to-do, change log.

## What the owner decided
- 1 Jan 2027: sign-up asks name, email or mobile number, and password. The company name and the country come on the next page. (The reference asks the company name on the first page and never the country.)
- Before: no one-time code by phone or mail; web on a computer first; many companies on one system; one market and one currency for a company.
- The owner is not a solar expert: explain each part in simple words before it is built.

## Part 1: the screens
| Key | Screen | What a person does there | Better than the reference |
|---|---|---|---|
| S1 | Sign up, sign in, forgotten password | Make an account; come in with email or mobile number | Shorter; works in every country, with the country code of the phone |
| S2 | Your company | Company name and country, then logo, colour, address, tax number; all but the first two can wait | Country sets money, tax, address form, units, language. Only fields that this country has |
| S3 | Team | Invite by a link that the owner sends in their own way; switch a person off; see where they are signed in | A person may be in two companies and change between them |
| S4 | Roles and rights | 8 ready roles, own roles, what each may see and do; see the app as another person | Says in plain words what a role can do. A right arrives with the part that needs it |
| S5 | My profile | Photo, name, language, light or dark, which notices | All languages that we have |
| S6 | Frame | Menu, search, button for new things, bell, company switch | The menu shows only what works already. No "coming soon" |
| S7 | Home | First days: the set-up steps. Later: what to do today | Numbers come only when their part is there; no empty charts |
| S8 | To-dos | Write one, give it to somebody, move the day, tick it off | Link to a customer or a project comes with parts 2 and 3 |
| S9 | Log of changes | Who changed what and when; filter; export | Old and new value side by side |

## Records
Person (one login) · Company (country, currency; the country cannot change after the first paper is issued, *guess*) · Membership (person + company + role + on or off) · Role with rights · Invitation (link, 7 days, once) · Session (device, last used) · File (opens only by a link that runs out) · Notice · To-do · Log entry.
Every record but Person and Session belongs to one company; the database keeps companies apart (this exists).

## Is there already / is missing
- There: the wall between companies, market packs, worker, about 50 design parts, languages.
- Missing: the web app itself, sign-in, and all records above. Old code to read, not to copy back: commit `1b2c0dc2c`.

## Waits for the owner
- **A mail service.** Without it an invite goes by a link that the owner copies. That works. But a person who forgot the password and has no colleague cannot get in. So it is needed before the first real customer. It is an outside account: the owner chooses.
- The slide check against bots (T-7230 to 7232): do we want such a thing? Not in part 1.

## Part 1 is done when
A new person signs up, makes a company in India, one in Germany and one in the USA, invites a second person with the role "sales", and that person sees only what sales may see, in light and dark, in each language, with a keyboard alone. Checked in the running app by an agent that did not build it.

## Where each of the claims of part 1 goes
- **S1 sign up, sign in** (8): T-867, T-868, T-869, T-870, T-7226, T-7227, T-7228, T-7229
- **S2 company** (7): T-571, T-7134, T-7135, T-5258, T-5259, T-7196, T-397
- **S3 team** (10): T-390, T-573, T-392, T-5262, T-5263, T-5264, T-5265, T-5266, T-5267, T-7139
- **S4 roles and rights** (13): T-341, T-653, T-5241, T-5242, T-5243, T-5244, T-5245, T-5257, T-687, T-851, T-871, T-7154, T-7155
- **S5 profile** (10): T-391, T-343, T-575, T-695, T-7203, T-375, T-394, T-7194, T-7195, T-7233
- **S6 frame** (15): T-683, T-684, T-685, T-7159, T-7160, T-7161, T-7177, T-7178, T-7179, T-7180, T-7182, T-7197, T-7200, T-3276, T-7222
- **S7 home** (6): T-570, T-7109, T-7131, T-7132, T-7133, T-5311
- **S8 to-dos** (18): T-540, T-541, T-576, T-577, T-578, T-830, T-831, T-832, T-833, T-7099, T-7100, T-7101, T-7103, T-7104, T-7105, T-7107, T-5308, T-7192
- **S9 log of changes** (12): T-342, T-388, T-389, T-550, T-710, T-6312, T-6313, T-6314, T-6315, T-6316, T-6317, T-6318
- **Later: part 2 sell** (50): T-344, T-7137, T-587, T-5260, T-5268, T-5269, T-5270, T-5271, T-5272, T-393, T-395, T-5240, T-5249, T-5250, T-5252, T-5310, T-7156, T-7157, T-542, T-7102, T-7108, T-549, T-551, T-633, T-708, T-809, T-2184, T-6298, T-6299, T-6300, T-6301, T-6302, T-6303, T-6304, T-6305, T-6306, T-6307, T-6308, T-7181, T-7183, T-7185, T-7188, T-7191, T-693, T-694, T-696, T-808, T-5300, T-5305, T-5246
- **Later: part 3 job** (4): T-3060, T-5251, T-5253, T-7158
- **Later: part 4 money** (7): T-4063, T-4064, T-5247, T-5248, T-7186, T-5261, T-7190
- **Later: part 5 after the job** (4): T-5228, T-5306, T-7184, T-7234
- **Later: part 6 team** (2): T-5254, T-5255
- **Later: part 7 extras** (20): T-345, T-346, T-387, T-568, T-569, T-7140, T-7141, T-7142, T-686, T-688, T-396, T-7151, T-7152, T-7153, T-364, T-365, T-5256, T-7106, T-7119, T-7120
- **Later: numbers on the home page, each with its part** (17): T-353, T-354, T-689, T-690, T-691, T-692, T-7110, T-7121, T-7122, T-7123, T-7124, T-7125, T-7126, T-7127, T-7128, T-7129, T-7130
- **Later: phone (owner: web first)** (19): T-355, T-356, T-373, T-374, T-574, T-3270, T-3271, T-3272, T-3273, T-3274, T-7111, T-7204, T-7206, T-7207, T-7208, T-7216, T-7223, T-7224, T-7225
- **Waits for the owner** (3): T-7230, T-7231, T-7232
