# Keys that are missing

Each connection is built to the official documents. Without its key it shows "Not connected" and does nothing. Put a key in `.env.local` under the name below, or paste it in the app under Settings, Connections where the table says "in the app".

| What for | Name | Where you get it | Cost | Where it goes |
|---|---|---|---|---|
| AI on every page, reading bills and papers | `ANTHROPIC_API_KEY` | platform.claude.com, API keys | by use | `.env.local` |
| Mail from the app (invites, notices, reports) | `MAIL_SMTP_URL`, `MAIL_FROM` | your mail provider, SMTP access | mostly in your mail plan | `.env.local` |
