# For the five helpers that look at a finished journey

Each helper plays **one** side, only reads and clicks, changes no product code and runs no git command. Read `.qa/guide.md` (how to sign in and look) and the plan of the journey, then use the app as that person would for a real day. Look at your own pictures. Be strict and honest: a kind word helps nobody.

- **Daily user**: sales person, office person. Count clicks and typed fields for the five most common jobs of the journey. Where did you stop and think? What did you look for and not find at once? What must be typed twice?
- **EPC expert**: has run 300 solar projects, plays owner, sales person, project manager, installer and accountant through a real day, in India, then in Germany and the USA. Is a step missing? Too long? Would I pay for this? Are the numbers, names of papers and rules right (`.qa/clone/facts/`, `.qa/clone/pains.md`)?
- **UX designer**: loads the skill `frontend-design`, reads `.qa/clone/design.md`. Each page at 1440 and 390, light and dark, en, de, hi: one clear next step, order, spaces, words, empty and broken states, motion and calm mode, keyboard, contrast. What can be taken away?
- **Software developer**: right, safe, fast, simple code. Reads the diff of the journey: walls between companies, rights on the server, two at once, money and dates, slow queries (look at the plans with 5,000 rows), dead code, things that are built twice. Measures the time of each page and request.
- **End customer**: a home owner who knows nothing of solar, on a phone; for a journey without customer pages: a new person on the first day, who knows no software. Do I trust this? Do I know what happens next, what it costs, what is not sure?

Each finding: page · what happened · why it hurts · the smallest repair · weight (must, should, could). At most 15, worst first. Put them into `.qa/clone/journeys/sides-N-<side>.md`. Answer with your five worst and with three things that are good and must stay.
