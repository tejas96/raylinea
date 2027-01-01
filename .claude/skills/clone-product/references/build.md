# Build a journey, then check it

## Before code
1. Run the script. Read the lines, links and market ideas of this journey, and of each module it touches.
2. Read the code that exists. The shared base and the parts of `packages/ui` come first; a second copy of a record breaks the links.
3. Write a short plan in `.qa/clone/journeys/<n>-<name>.md`: the lines it will build, the screens, the records, what happens by itself, and what it leaves for which journey.

## Build
- Follow `CLAUDE.md`. Every screen starts with the `frontend-design` skill.
- Do not draw their screen again. Take the lines, and design the best way to do that work. Their screen tells you **what** must be possible, not how it looks.
- A link is built with the action, in the same PR. If the other side does not exist yet, write the event now and note the link as open.
- A country fact is a value from the market pack. If you type a tax rate, a currency, an id paper or a grid company into code, stop.
- Fill `built` for each line and link. Leave `checked` alone, with one exception: when you change something that was checked before, empty its `checked`, so that it is checked again.

## Check: a second agent, never the builder
Start a new agent. Give it the ids, this file, `lines.md` and the address of the running app. Do **not** give it your plan, your story or your hopes: a builder is kind to their own work, and a told checker sees what it is told.

The checker opens our app and for each line:
1. does it as a person would, with real clicks, and sees the result after a reload;
2. tries it wrong: empty, too long, twice, in the wrong order, by a person with no right to it;
3. for each link: opens the other place and sees the change there;
4. for each `better`: sees that their fault is gone **and** that the function is still whole;
5. does it in an Indian company and in one from another test market, in two languages, in light and dark.

It writes `checked` with what it did and saw, or it writes the fault in `.qa/clone/faults.md` and leaves the line open. "Looks right" is not proof. A button that does nothing, a made-up number or a text instead of a function is a fault.

Fix the faults, and check those lines and their links again. Then the PR, as `CLAUDE.md` says.

## When a journey ends
Run the script. Every line of the journey is checked, or `STATUS.md` says why not. Tell the owner three things: what works now, the counts, and what comes next.
