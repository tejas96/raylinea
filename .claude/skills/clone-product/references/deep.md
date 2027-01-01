# Walk 1: the code behind the page

A page shows what it wants to show. Its code knows more: the choices of a list you never opened, the limit of a field, the message of an error you never made, a right, a status that no test record has yet. This walk finds those, and above all it finds **links**.

## What you may read
What the browser got for our own account when a page opened: the page's code files, and the answers of their server. Read them from the browser's network list (`read_network_requests`, then the body by its `requestId`). You run nothing in their page. You open no address yourself except that of a code file that the page already loaded. You open no door that the screen does not give. Skip keys, tokens and anything about another company; never write them down.

The code on their server never comes to us. What it decides, you learn by trying: change one thing, look, change it back.

## What to look for

| In the code | It tells you |
|---|---|
| Page addresses | Pages that no menu shows |
| Lists of fixed values | Every status, type, role, reason, and their order |
| Checks on a field | Must or may, smallest, biggest, shape |
| Messages | Errors and warnings you did not see |
| Rights and plan switches | Who may do what; things that are off |
| Sums done in the browser | The maths of a price, a size, a saving. Write the formula in words, and try it with two real cases |
| What is loaded again after a save | **The links**: save A makes B, C and D load again |
| Country words, tax rates, state lists | India facts for `markets.jsonl` |

| In the data | It tells you |
|---|---|
| Fields that the screen does not show | What a record really holds |
| Ids of other records | Which record belongs to which |
| A number beside its parts | How it is added up |

## How
1. Open one page of the module in your tab. **First read the answers of their server**, because they are gone when you leave the page. Then take the list of files (`read_network_requests`, with a `urlPattern` when it is long). The names of the files already tell you a lot: each dialog and tab often has its own.
2. Read the files of this module. The network tool cuts a body near 12,000 characters. For the whole file, open the file's own address in your tab and use `get_page_text` with a high `max_chars`. A very big one is saved by the tool in its results folder: search in it there as text, and never run it.
3. No record yet, so a detail page does not open? Open its "new" page: it often loads the same files.
4. **Shared files, once for the whole product.** To find the words file, search the loaded files for a label that you see on the screen. The facts go into `.qa/clone/shared.md`: the rights, the words, the statuses, the menu and its roles, the page addresses, the maths. Names of word groups may stand there and in `claims.jsonl`, and nowhere else.
5. **The words of your module.** Read its groups first: they hold most rules and messages. Then check that the code uses them, because old words stay in the file after a function is gone.
6. Skip drawing code, icons and general parts. Look for the table above.
7. For each fact: is there a line? Yes: add `"code"` to `found`, and correct its `detail` if the code knows better. No: write a new line with `seen: "no"`.
8. What is loaded again after a save is wider than what really changes. Write a link only when you can name the place and what changes there, with `when: "not tried"`.
9. Add `"code"` to a page's `walks` only when you opened that page too.

Walk 2 then tries each `seen: "no"` line in the app. What stays `no` says why in its `detail`: old code, another plan, a right we do not have.

## Facts in, code out
The one who reads their code is never the one who builds. Write what it **does**, in plain words: no piece of code, no name of a function, no text of a message. Raw files stay in the session's scratch folder and go away with it. The builder gets the lines and nothing else. So our product is ours, line by line.
