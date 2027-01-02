# Attendance machines (eSSL, ZKTeco): push protocol

State: **no official document of the protocol is open.** Searched on 1 Jan 2027: zkteco.com shows only a page that compares "ZKTeco PUSH Protocol" with its other kits, without the protocol; esslsecurity.com has no such page (its download address gives 404). A dealer hosts ZKTeco's short "General Introduction of PUSH SDK" (2012): it lists abilities, no addresses or fields.
As the task asks, **no adapter facts are written here**.

## What is known
- The machine **sends** its records by HTTP to a server address that is typed into the machine (cloud server or "ADMS" setting). No open port at the customer.
- It also asks the server for waiting commands.
- Copies of a ZKTeco paper "Attendance PUSH Communication Protocol" (2020) lie on file-sharing sites, and open projects use paths that begin with `/iclock/`. We did not take fields from there: the rights are not clear and the version is not sure.

## How to get the official paper
- **ZKTeco:** the country's ZKTeco office or the dealer of the machine: "Please send the PUSH protocol document for model …, firmware …".
- **eSSL (India):** `support@esslsecurity.com`, `sales@esslsecurity.com`; its site has a heading "3rd Party Software Integration".

## Until then
Import of a **file** (CSV from the machine's own software: person number, date, time, in or out) and check-in by phone in our app. Both work with every maker.

## To think of before building
Old machines often send **without encryption and without a password**; only the serial number names them. Times are local time of the machine. Fingerprints and faces must **never** come to us: take number and time only.
