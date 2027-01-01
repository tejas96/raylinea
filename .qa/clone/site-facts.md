# Facts from the website of the reference product

Read on 1 January 2027. In our own words. Most guides say they were updated in September 2026. Their numbers are claims, not proof: check each one with the official source before it goes into a market pack.

"India only" marks a fact that belongs in the India market pack, not in the code.

## Size from a bill, savings, payback

- Free calculator inputs: state (20 states), monthly bill, free roof area, price per kW. Method: bill ÷ average state tariff = units; units ÷ average state yield = kW; then the roof area limits it. `/tools/solar-subsidy-calculator`
- Calculator defaults: Rajasthan, bill ₹3,500, roof 600 sq ft, ₹55,000 per kW, panel 550 W. Result: 3.5 kW, 7 panels, about 315 sq ft (45 sq ft per panel), cost ₹1.93 lakh, subsidy ₹78,000, customer pays ₹1.15 lakh, saving ₹3,500 a month, payback 2.7 years, 4.4 t CO2 a year, ₹13.8 lakh net over 25 years. `/tools/solar-subsidy-calculator`
- Calculator assumes the tariff rises 3% a year and panels lose 0.5% a year. `/tools/solar-subsidy-calculator`
- The real quote does not use an average: it goes back through the tariff slabs to the units, then simulates the net-metering bill for each month. They say a flat "units × tariff" can move payback by more than a year. `/solar-proposal-software`
- Quote result parts: price with tax, subsidy line, net price, bill before and after, saving year 1, saving 25 years, payback, IRR (pay in full), generation, CO2. `/`

## Generation method

- Quick quote: PVGIS 5.3 yield with a flat 16% loss. About 7% below the detailed run, on purpose. `/solar-generation-accuracy`
- No weather service: state average yield with a monthly profile. `/solar-design-software`
- Designer: hourly run over 8,760 hours, Perez sky model, one-diode panel model from the datasheet, glass reflection, cell temperature, inverter. `/solar-generation-accuracy`
- Losses in their test: soiling 4%, light-induced 1.5%, mismatch 2%, DC wiring 1%, inverter 97.5%, AC wiring 1%. Tilt 15° south, no shade. `/solar-generation-accuracy`
- Their result for 12 cities: 1,389 (Kochi) to 1,659 (Delhi) kWh per kWp a year. Within +0.36 to +0.43% of pvlib set up like PVsyst; −0.38% against NREL SAM. PVsyst itself not yet run. `/solar-generation-accuracy`
- Shade: 6 points per panel, every 30 minutes, 12 typical days of the year, against obstructions, parapets and other rows; neighbours and trees within 12 m come from height data. `/solar-design-software`
- Real against promised: nightly, corrected for the real sun of the month. They want 10 plants and 30 plant-months before they publish it. `/solar-generation-accuracy`

## Engineering numbers seen in their pictures

- String check example: 18 panels in a string (4 to 19 allowed), 1,013 V at the coldest time against a limit of 1,100 V; current × 1.25 against the inverter limit. `/`
- Cable example: DC 4 mm² with 0.37% drop, AC 4C × 2.5 mm² with 0.78% drop, breaker 20 A. `/`
- Layout examples: 1 m clear at the roof edge, a walkway each 8 or 10 columns. `/solar-design-software`, `/`

## Home subsidy (PM Surya Ghar): India only

- ₹30,000 per kW for the first 2 kW, ₹18,000 for the third kW, nothing after: cap ₹78,000. Special states and territories: ₹33,000 and ₹19,800, cap ₹85,800. `/blog/pm-surya-ghar-subsidy-guide`
- Special: Uttarakhand, Himachal Pradesh, Jammu & Kashmir, Ladakh, North-East with Sikkim, Andaman & Nicobar, Lakshadweep. `/blog/pm-surya-ghar-subsidy-guide`
- Counted on panel DC size, not the inverter; part kW counts in proportion (2.5 kW = ₹69,000). Batteries and hybrid inverters add nothing. Off-grid gets nothing. `/blog/pm-surya-ghar-subsidy-guide`
- Once per connection: an older subsidy is taken off, up to 3 kW in total. A moved system gets nothing. `/blog/pm-surya-ghar-subsidy-guide`
- Some states add a top-up; the amounts differ. `/blog/pm-surya-ghar-subsidy-guide`
- It is paid to the homeowner (or to the loan account first when there is a loan), never to the installer. So the quote shows the full price and the subsidy as its own line. `/blog/pm-surya-ghar-subsidy-guide`
- Housing societies: ₹18,000 per kW (₹19,800 special) for shared supply only; limit is the lower of the real size and 3 kW × houses, up to 500 kW, with residents' own systems counted in. `/blog/pm-surya-ghar-subsidy-guide`
- Who may get it: home connection on the grid, roof or balcony or raised frame, a registered vendor, locally made panels with local cells, same name on bank account and bill. No business or government connection. `/blog/pm-surya-ghar-subsidy-guide`
- One panel that is not locally made removes the subsidy for the whole system. "Give it up" homes may use any panel, and cannot go back after the installation is sent. `/blog/pm-surya-ghar-subsidy-guide`
- Portal steps: register → apply with consumer number → feasibility (waived up to 10 kW, load raised by itself) → choose vendor and upload agreement → install, serial numbers, certificate, photos with place → customer checks and sends → inspection and net meter → commissioning certificate → bank details and redeem → paid. `/blog/pm-surya-ghar-subsidy-guide`
- Time: about 15 days from the redeem request when all is correct. Since 3 September 2026 a "confidence score" under 70% asks for a signed promise and an ID. `/blog/pm-surya-ghar-subsidy-guide`
- Since 26 May 2026 a serial number used before is refused. DC may be up to 10% over the applied size; the inverter AC size may not be over the sanctioned load. `/blog/pm-surya-ghar-subsidy-guide`
- Vendors should not hold an application over 60 days; 66 vendors were switched off in August 2026. `/blog/pm-surya-ghar-subsidy-guide`
- The scheme runs to 31 March 2027. Rules for the time after that are not known: the market pack needs an end date. `/blog/pm-surya-ghar-subsidy-guide`
- Cells list (ALMM List-II) applies to net-metered systems commissioned after 31 December 2026. `/blog/pm-surya-ghar-subsidy-guide`

## Steps of a home job, with times: India only (the order is general)

- Survey and proposal: same visit to 2 days. Application and feasibility: 1 to 3 weeks. Agreement, advance, material: 1 to 2 weeks. Work on the roof: 1 to 3 days. Net meter and inspection: 1 to 4 weeks. Subsidy: up to 30 days after commissioning. All together 6 to 12 weeks. `/blog/rooftop-solar-installation-process`
- Business systems skip the subsidy steps; the rest is the same. `/blog/rooftop-solar-installation-process`
- Survey must record: usable roof area after obstructions, heights of tanks, parapet, stair room and all taller things within 12 m, consumer number, sanctioned load, tariff type, 12 months of units, slab age and state, waterproofing, how material gets up, inverter place, earth pits, cable lengths. `/blog/rooftop-solar-installation-process`
- A 3 kW system on an elevated frame needs about 250 to 300 sq ft without shade. `/blog/rooftop-solar-installation-process`
- Most electricity companies allow a system up to the sanctioned load, some up to 110%. Above it: refusal, or a load increase first. `/blog/rooftop-solar-installation-process`
- Order: no material is bought before feasibility is approved. Then agreement, advance, dispatch. `/blog/rooftop-solar-installation-process`
- Parts of a home delivery: panels, inverter, frame, DC and AC cable, DCDB and ACDB with surge protection and breakers, earthing kit, lightning arrester, connectors, trays or conduit, fasteners. `/blog/rooftop-solar-installation-process`
- Folder for the inspector: datasheets and test certificates, earth pit photos, line diagram, declaration for local panels, structure drawing. A second visit costs about two weeks. `/blog/rooftop-solar-installation-process`
- Handover: warranty papers, inverter app login, cleaning plan, how to read the meter and the next bill, when to call. `/blog/rooftop-solar-installation-process`
- The net-meter application is in the customer's name; the vendor files and follows it; the customer signs the agreement and pays the meter charge. `/blog/rooftop-solar-installation-process`
- Usual stops: size over sanctioned load, names that differ, wrong panels, failed inspection (earthing, arrester, labels, clearance), vendor too slow. `/blog/rooftop-solar-installation-process`

## Home loan for solar: India only

- Up to 3 kW: up to ₹2 lakh, no security, repo rate + 0.5% (5.75% at a 5.25% repo in September 2026). Above 3 kW: up to ₹6 lakh at the home-loan rate. `/blog/solar-loan-india`
- Own share 10 to 20%. Time up to 120 months with 6 months without payment. Floating rate. No fee at several banks. `/blog/solar-loan-india`
- Above ₹2 lakh the bank wants tax papers and at least ₹3 lakh net income a year; own share at least 20%. `/blog/pm-surya-ghar-subsidy-guide`
- Example: ₹1,80,000 with tax, 20% own share, loan ₹1,44,000, 10 years, 5.75% = about ₹1,580 a month. After ₹78,000 subsidy is paid in: ₹66,000 left, or about ₹730 a month. `/blog/solar-loan-india`
- Bank pays in two parts, about 70% at sanction and the rest after the check of the installation, to the vendor. So money from the loan has two milestones. `/blog/solar-loan-india`
- Show two cases: subsidy used to pay back early, and not used. Say that the rate can change. `/blog/solar-loan-india`
- Papers: ID and tax card, latest bill in the applicant's name, income proof, bank statements for 6 to 12 months, the quotation with list of materials, application number or feasibility letter, sometimes roof photos and proof of ownership. `/blog/solar-loan-india`
- A tenant needs the owner in the application. A housing society borrows with a resolution and its accounts. `/blog/solar-loan-india`

## Structure and wind

- Low-rise: 0.3 to 1 m above the roof. Elevated: about 2 to 2.5 m clear. Metal roof: rails clamped to the sheet, no row gap, follows the slope. Ground mount and carport: foundations. `/blog/solar-mounting-structure-india`
- Steel per kW: low-rise 25 to 40 kg, elevated 40 to 70 kg, metal roof less (no legs). `/blog/solar-mounting-structure-india`
- Price per kW: low-rise ₹3,000 to 4,500, elevated ₹5,000 to 8,000, metal roof ₹2,500 to 4,000. India only. `/blog/solar-mounting-structure-india`
- Weight: panels and rails 12 to 18 kg per m²; elevated with concrete feet 40 to 80 kg per m². The load at each foot matters more than the average. `/blog/solar-mounting-structure-india`
- Wind: uplift decides. Uplift per foot minus the weight on it = anchor force. India uses IS 875 part 3, basic wind speed about 33 to 50 m/s. Other countries need their own wind code. `/blog/solar-mounting-structure-india`
- At 39 m/s one foot can see a few hundred kg of lift. `/blog/rooftop-solar-installation-process`
- Layout rules: about 1 m clear at the edge, a walkway every few columns, never in front of the roof door, tilt near the latitude, lower where it is windy or dusty. `/blog/solar-mounting-structure-india`
- Material line in a quote: hot-dip galvanised with the coating in microns, SS 304 fasteners, extra care near the sea. `/blog/solar-mounting-structure-india`

## Change of installer in the middle of a job: India only

- The customer can choose another vendor and upload a new agreement until the installation details are sent. After that: only by a complaint to the portal and the electricity company. The application number stays. `/blog/change-vendor-pm-surya-ghar`
- Their own subsidy guide says something else (only before the agreement is uploaded). Check the official manual. `/blog/pm-surya-ghar-subsidy-guide`
- New since September 2026: the vendor uploads the agreement with the full price with tax, the customer gets a message and must approve it before installation details can be filed. `/blog/change-vendor-pm-surya-ghar`
- The model agreement asks for 5 years warranty, 5 years full maintenance and a performance ratio of 75% at commissioning. Payment steps are free to agree. `/blog/change-vendor-pm-surya-ghar`
- Good payment steps: booking, material on site, installation, rest after commissioning. `/blog/change-vendor-pm-surya-ghar`
- A project taken over from another company needs: what is on the roof, who owns it, serial numbers already used, money settled or not. A project lost needs a signed note of supplied, installed, paid and returned. `/blog/change-vendor-pm-surya-ghar`
- Complaints on the portal: 30 days to solve, with a tracking number. `/blog/change-vendor-pm-surya-ghar`

## Which panel is allowed: India only

- Two different rules. ALMM: the list of models that may be installed (List-I panels, List-II cells, List-III wafers from June 2028). DCR: panel and cells both made in India, needed for the subsidy. A panel can pass the first and fail the second. `/blog/almm-dcr-modules-explained`
- List-I is needed on all grid-connected kinds except a private plant behind the meter. `/blog/almm-dcr-modules-explained`
- List-II cells: net-metered and open-access systems were free of it until 31 December 2026, by commissioning date. So from today (1 January 2027) it applies, unless the ministry moved the date again: check. "Give it up" homes are free of it until 31 March 2027. `/blog/almm-dcr-modules-explained`
- The rule depends on project kind and commissioning date, not on the order date. A late project can need other panels. `/blog/almm-dcr-modules-explained`
- It can fail at three moments: at approval, at commissioning, at the subsidy. `/blog/almm-dcr-modules-explained`
- Serial numbers: the portal takes the panel numbers from the certificate number; inverter numbers are typed in. Serial on the roof = serial on the certificate = serial on the portal. `/blog/almm-dcr-modules-explained`
- Price: local panels about ₹22 to 26 per W, others ₹14 to 16 (2026). `/blog/almm-dcr-modules-explained`
- Papers to collect per purchase: list entry with its date, cell source, certificate for these serials, serial list as a file, tax invoice, product and performance warranty, datasheet and test reports, photos of labels and delivery note. `/blog/almm-dcr-modules-explained`

## Tax on a solar sale: India only (general idea: one or more rates, each on its share of the price)

- Supply with installation: 70% of the price counts as goods at 5%, 30% as service at 18%. Together 8.9%. It is fixed by law, not by the real cost of the material. Since 22 September 2025 (before: 13.8%). `/blog/gst-on-solar-india`
- Price with tax → price without: divide by 1.089. `/blog/gst-on-solar-india`
- Examples: ₹1,80,000 → tax ₹16,020 → ₹1,96,020. ₹3,00,000 → tax ₹26,700 → ₹3,26,700. `/blog/gst-on-solar-india`
- Goods only (no installation): 5% on all. Service only: 18% on all. Work that counts as fixed to land may be 18% on all: ask a tax adviser. `/blog/gst-on-solar-india`
- Own line at 18%: battery, inverter sold alone, structure sold alone, cables, boards, maintenance, design and advice. A battery must not sit inside the 8.9%. `/blog/gst-on-solar-india`
- Codes: panel 8541, inverter 8504, battery 8507, structure 7308, cable 8544, boards 8537 / 8536, installation 9954 (995461), maintenance 9987, design 9983. `/blog/gst-on-solar-india`
- Invoice for a job has two lines: system (70%) and installation (30%). `/blog/gst-on-solar-india`
- The place of the site decides, not the customer's address: same state = two half taxes (CGST + SGST), other state = one (IGST). `/blog/gst-on-solar-india`
- Tax is on the full price. The subsidy is never taken off the taxed amount. `/blog/gst-on-solar-india`
- Invoice must have: seller name, address and tax number, running number, date, customer and tax number if any, place of supply with state code, code per line, quantity, taxable value after discount, rate and amount of each tax, reverse charge yes or no, signature. Private customer from ₹50,000: name and address. `/blog/gst-on-solar-india`
- E-invoice: for business customers when the company's yearly sales passed ₹5 crore in any year; from ₹10 crore it must be reported within 30 days. Not for homeowners. `/blog/gst-on-solar-india`
- Returns: GSTR-1 by the 11th (13th after the quarter for small firms), GSTR-3B by the 20th. Code summary with 4 digits up to ₹5 crore, 6 above. `/blog/gst-on-solar-india`
- Tax paid on purchases comes back as credit; a supplier bill not paid in 180 days loses it until paid. Purchases are often at 18% and sales at 5%, so credit grows: a refund can be asked. `/blog/gst-on-solar-india`
- Credit note for a year: not after the November return of the next year. `/blog/gst-on-solar-india`

## Getting leads

- Lead sources to offer in the source list: portal listing, past customer, chat or housing group, Google profile, own website, electrician / dealer / builder, housing society, event, IndiaMART / JustDial, Meta ads, Google ads, cold visit to a business, walk-in. `/blog/how-to-get-solar-leads-india`
- The smallest useful lead form: name, WhatsApp number, monthly bill (and city). Each more field costs leads. `/blog/how-to-get-solar-leads-india`
- Lead record: date, name, source, bill, stage, next action. `/blog/how-to-get-solar-leads-india`
- Target for the first answer: 10 minutes in working hours. Measure cost per closed job per source, not per lead. `/blog/how-to-get-solar-leads-india`
- Ask for a referral at two moments: just after commissioning, and after the first low bill. Good triggers for an automation. `/blog/how-to-get-solar-leads-india`
- Helpers who bring jobs get a fixed commission per closed job, paid fast. `/blog/how-to-get-solar-leads-india`
- WhatsApp needs the person's permission before a business message, and a stop wish must be kept. India also has sender rules for promotion texts. `/blog/how-to-get-solar-leads-india`
- Vendor registration for the subsidy portal: bank guarantee ₹2.5 lakh per state or ₹25 lakh for the country. India only. `/blog/how-to-get-solar-leads-india`

## What a full quotation holds (16 parts)

- Number, date, valid until · customer and site (consumer number, electricity company, sanctioned load, phase, 12 months of units, roof type, free area, roof height) · DC and AC size, number of panels · yearly generation as a range with its assumption · list of materials with make, model, amount · price without tax, tax, total · subsidy and net price · saving and payback as an estimate · payment steps · timeline (ours and the electricity company's apart) · four warranties · maintenance · net metering: who does and who pays what · exclusions · customer's duties, cancelling · company data and acceptance. `/blog/solar-quotation-format`
- Four warranties on their own lines: panel product (often 10 to 15 years), panel output (25 to 30), inverter (5 to 10), our own work (own choice). `/blog/solar-quotation-format`
- Area: 10 to 12 m² without shade per kWp. Clear-day output: 4 to 5.5 units per kWp a day; the yearly mean is lower. India only numbers. `/blog/solar-quotation-format`
- Usual exclusions: civil work, extra frame height, cable over a set length, load increase fee, electricity company charges. `/blog/solar-quotation-format`
- Maintenance under the home scheme: free for 5 years from commissioning; say visits a year, cleaning or not, answer time; then the price of a yearly contract. India only. `/blog/solar-quotation-format`
- Example net price: ₹1,96,020 with tax − ₹78,000 = ₹1,18,020. `/blog/solar-quotation-format`

- Quote validity: 7 to 15 days is usual. `/blog/solar-quotation-format`

## Size from units (hand method)

- Size in kW = mean units a month ÷ (30 × units per kW per day). Default 4 units a day, so units ÷ 120. Careful value 3.5, so ÷ 105. The 4 and 3.5 are India only; the formula is for all. `/blog/solar-system-size-from-electricity-bill`
- Use the mean of 12 months of units, not the money. A bill each two months: add six bills and divide by 12. Add planned load (car, AC, cooker). `/blog/solar-system-size-from-electricity-bill`
- Round to 0.5 kW, then check roof and panels. Panels = size in W ÷ panel W, rounded up. `/blog/solar-system-size-from-electricity-bill`
- Three limits, the smallest wins: need from the bill, free roof area (10 to 12 m² per kWp, 108 to 129 sq ft), size that the grid company allows. `/blog/solar-system-size-from-electricity-bill`
- Some grid companies count panel DC, some inverter AC. This must be a setting per company. `/blog/solar-system-size-from-electricity-bill`
- Since February 2024: up to 10 kW needs no feasibility study and the load is raised by the company; up to 5 kW grid upgrades are free. India only. `/blog/solar-system-size-from-electricity-bill`
- Extra units left at the end of the settlement time are paid low or lost, so a larger system than the yearly use earns little. First kW save the most, because they remove the dearest units. `/blog/solar-system-size-from-electricity-bill`
- Never show a bill of zero: fixed charge, meter rent and duties stay. Show month by month. `/blog/solar-system-size-from-electricity-bill`

## Prices 2026: India only

- Installed price with tax, home, on grid: 1 kW ₹70,000 to 1,05,000 · 2 kW 1.10 to 1.70 lakh · 3 kW 1.50 to 2.25 · 4 kW 1.95 to 2.85 · 5 kW 2.40 to 3.50 · 10 kW 4.50 to 6.50. `/blog/rooftop-solar-cost-per-kw-india`
- So the price per kW falls with size: fixed costs (survey, papers, meter, earthing, crew visit) are shared. A price list needs a fixed part and a part per kW. `/blog/rooftop-solar-cost-per-kw-india`
- What moves the price: panel origin and type, inverter brand, phase and warranty, frame height and steel, cable length, grid company charges, tax, service included. `/blog/rooftop-solar-cost-per-kw-india`
- With battery: 40 to 70% more than on grid. Battery ₹12,000 to 30,000 per kWh. `/blog/rooftop-solar-cost-per-kw-india`
- Simple payback = net price ÷ saving in a year. Example: (₹1,90,000 − 78,000) ÷ (4 × 3 × 365 × ₹7) = 3.7 years; at ₹5 per unit 5.1 years. `/blog/rooftop-solar-cost-per-kw-india`
- Simple payback leaves out: panels getting weaker, a new inverter in the life of the system, cleaning, and how extra units are paid. Show the assumptions. `/blog/rooftop-solar-cost-per-kw-india`

## Net metering

General idea, three ways to pay for power sent to the grid. Each market and each grid company picks one. `/blog/net-metering-process-india`

- Net metering: units out are taken off units in, one for one; the rest is carried to the next bill; what is left at the end of the year is paid at a low rate. `/blog/net-metering-process-india`
- Net billing: units in cost the normal price, units out earn money at their own lower rate. `/blog/net-metering-process-india`
- Gross metering: all solar power is sold at a fixed rate, use is billed as before. `/blog/net-metering-process-india`
- Example: 420 in, 300 out = pay for 120. `/blog/net-metering-process-india`

India only, same page:

- No feasibility study up to 10 kW. Above: 15 days, else it counts as approved. Commissioning in 15 days by rule; real life is weeks to two months. `/blog/net-metering-process-india`
- 500 kW or the sanctioned load, the lower one, is only the fallback where a state has no own rule. `/blog/net-metering-process-india`
- State rules decide who may have it, size caps, fees, settlement period and rate. Example Maharashtra: fee ₹500 up to 20 kW, ₹100 for each more 20 kW; rest paid at the end of the financial year. `/blog/net-metering-process-india`
- A draft of March 2026 would allow a charge above 5 kW and ask for storage above 500 kW, from 1 October 2026. Check if it became law. `/blog/net-metering-process-india`
- Steps: apply → choose vendor → feasibility → install → details and photos → meter and agreement → inspection → commissioning. `/blog/net-metering-process-india`
- Papers: bill, mobile and mail of the connection, ID, bank proof, vendor agreement, panel and inverter make, model and serials, local-panel proof, photos with place, completion report, signed agreement, meter test report if the customer buys the meter, fee receipt; for a company or society a resolution or letter; for a tenant the owner's consent. `/blog/net-metering-process-india`
- The meter comes from the grid company or is bought by the customer from an approved maker and tested: the project needs a field for who supplies it. `/blog/net-metering-process-india`
- Show grid company fees as separate lines in the quote. One person per file checks the portal every few days. `/blog/net-metering-process-india`

## Duties of a registered installer: India only

- Registration: bank guarantee ₹2.5 lakh per state or ₹25 lakh for all, valid at least 5 years plus 90 days to claim; at least 3 trained technicians; tax card and tax number; signed declaration. `/blog/pm-surya-ghar-vendor-registration`
- So the company record needs: states where it may work, guarantee number, its end date and claim date, technician certificates with dates. A reminder before the end is useful. `/blog/pm-surya-ghar-vendor-registration`
- 5 years of free full maintenance on each system, parts included. It goes on after the scheme ends. `/blog/pm-surya-ghar-vendor-registration`
- Lump-sum quotes are not wanted (ministry, November 2025): each main part with its data, performance promise, base price, extras and tax. `/blog/pm-surya-ghar-vendor-registration`
- Complaints: 8 days to answer, then a reminder, a last warning at day 15, then the account is off for one month. Customer complaints on the portal have a 30-day target. `/blog/pm-surya-ghar-vendor-registration`
- Their dashboard picture shows "reminder day 8, show-cause day 15", while a product page says a 7-day limit. Use 8 and 15 after checking the official paper. `/`, `/solar-crm-software`
- Ratings start after 50 systems: 51 to 250 by customer feedback, 251 to 1,500 and above with site checks. `/blog/pm-surya-ghar-vendor-registration`
- Generation data from inverters must be shared with the national portal when the installer collects it. `/blog/pm-surya-ghar-vendor-registration`

## Selling process

- Follow-up plan after a proposal: day 0 proposal with net price and saving · day 1 any question · day 3 photos of a system near by or warranty terms · day 7 loan and EMI · day 14 another option, for example smaller · day 30 polite last message, then a monthly list. Stop when the person asks. `/blog/close-more-rooftop-solar-deals`
- Questions at the first call: a photo of the last bill and a summer bill, who owns the roof, concrete or sheet, who else decides. `/blog/close-more-rooftop-solar-deals`
- A lost lead must have a reason. Review by source, time to close and reason. `/blog/close-more-rooftop-solar-deals`
- Each visit ends with a next step and a date. `/blog/close-more-rooftop-solar-deals`
- EMI check value: ₹1,00,000 at 5.75% for 10 years = about ₹1,098 a month. `/blog/close-more-rooftop-solar-deals`
- After commissioning: ask for a review with a direct link, ask for one name, keep a list of customers who agree to talk to others. `/blog/close-more-rooftop-solar-deals`

## Running an installer company: India only, the ideas are general

- Four kinds of company: full installer, dealer, franchise, maintenance only. The product should fit a maintenance-only company too. `/blog/start-solar-business-india`
- Licences to keep with an end date: electrical contractor licence, supervisor certificate, worker permits, vendor registration, insurance. `/blog/start-solar-business-india`
- Price is built up from: equipment, structure and small parts, labour, transport, paperwork time, 5 years of maintenance, warranty risk, overhead, then margin. `/blog/start-solar-business-india`
- Team of a small company: sales, surveyor or designer, licensed supervisor, crew of 2 to 4. `/blog/start-solar-business-india`
- One checklist per job: portal status, photos, inspection date, payments. Money is short when many jobs wait for inspection, so show the cash that is stuck. `/blog/start-solar-business-india`
- Test tools whose readings go into papers: insulation tester, earth resistance tester, clamp meter. `/blog/start-solar-business-india`

## What a buyer will test before choosing: from their own buyer's guide

- Subsidy test values, India only: 2.5 kW = ₹69,000 · 3 kW and 5 kW = ₹78,000. `/blog/best-solar-software-india`
- Tax test value, India only: ₹2,00,000 before tax = ₹17,800 tax (₹7,000 + ₹10,800). `/blog/best-solar-software-india`
- Questions a buyer asks: can I change tariffs myself · do savings use real slabs or one flat rate · which weather source · what happens with a wrong panel on a subsidy job · survey in flight mode, then sync · which papers for which electricity company · can I take out all leads, projects, papers and invoices myself as CSV or Excel. `/blog/best-solar-software-india`
- The site names no data export of its own: a place to be better. I saw no such claim on any page. `/blog/best-solar-software-india`
- No private software can send the application on the national portal. Software only prepares it. India only. `/blog/best-solar-software-india`
- Tax number, tax card and bank code fields are checked while typing. `/blog/best-solar-software-india`
- First month of a new company: days 1 to 7 set up and bring in live leads and open projects only · 8 to 14 one sales person and one site person · 15 to 21 move open jobs in at their real stage and make papers for two · 22 to 30 everybody. So import needs "project at stage X". `/blog/best-solar-software-india`

## Data, account deletion and refunds of their product

- Deletion: the button opens an email. Answer in 7 days, done in 30 days, out of all backups in 90 days. Invoices stay up to 8 years (tax law), the change log up to 2 years. `/delete-account`, `/privacy`
- So deletion by themselves, in the app, with a download first, would be better than theirs. `/delete-account`
- Backups: 14 days on the server, 90 days outside for the database, 14 days for files. A standby copy runs in another country. `/privacy`
- Survey drafts and photos wait on the phone up to 7 days. `/privacy`
- Roof and sun data from Google is kept 30 days, unless it is saved in a design or proposal. `/privacy`
- Design commands send roof shapes, panels, size and bill amount to the AI, never the customer's name or phone. `/privacy`
- The customer's data belongs to the installer; the software company only works on it for them. India only: the last part of the data protection law starts in May 2027, so consent of the customer must be recorded. `/privacy`, `/blog/best-solar-software-india`
- Refund in full: paid but no plan, charged twice, charged after cancelling or a wrong amount, paid function missing for long. No refund for the rest of a period. `/refunds`
- Times: answer in 2 working days, decision in 7, money back in 5 to 7 working days to the same payment method. `/refunds`

## Their plans and price: India only

- Basic ₹4,999 a month or ₹39,999 a year (to 100 kW) · Pro ₹7,999 or ₹59,999 (to 1 MW) · Premium ₹11,999 or ₹89,999 (to 10 MW) · Enterprise by agreement. `/pricing`
- Older accounts keep 50 kW, 500 kW and 5 MW. Design credits were sold before October 2026 and are gone. `/refunds`

## Their stages and checks: India only

- 13 stages: booked → applied on portal → feasibility → vendor chosen and agreement uploaded → material bought and sent → installation → installation details on portal → net meter applied → inspection → net meter installed → commissioning certificate → subsidy requested → subsidy paid and handover. `/solar-crm-software`
- Usual days shown in a picture: agreement 7, installation 5, installation details 2. `/`
- Checks before sending: size within ±10% of the load, earthing 5 ohm or less, no double serial, same name everywhere, all photos, all papers. `/solar-crm-software`

## More on the subsidy: India only

- The first government text says 60% of the cost for the first 2 kW and 40% for the third, at fixed benchmark prices. In use are the fixed amounts. `/blog/rooftop-solar-cost-per-kw-india`
- State money must also show on the national portal since July 2025, so keep state top-up as its own line. `/blog/pm-surya-ghar-subsidy-hindi`
- A builder may claim for a housing society that does not exist yet, with a signed promise to hand the system over. `/blog/pm-surya-ghar-subsidy-hindi`
- The vendor may fill in the customer's application only after the customer allows it on the portal. `/blog/pm-surya-ghar-subsidy-hindi`
- Only the vendor can correct the GPS place of photos, and only while sending the installation. `/blog/pm-surya-ghar-subsidy-hindi`

## Where their own pages do not agree: check before use

- Commercial studies and service: in Premium on `/solar-proposal-software`, in Pro on `/pricing`.
- Subsidy time: 15 days on `/blog/pm-surya-ghar-subsidy-guide`, up to 30 days on `/blog/rooftop-solar-installation-process`.
- Change of vendor: until the agreement is uploaded on `/blog/pm-surya-ghar-subsidy-guide`, until the installation is sent on `/blog/change-vendor-pm-surya-ghar`.
- Cells list: from 1 June 2026 on `/blog/start-solar-business-india`, after 31 December 2026 on `/blog/almm-dcr-modules-explained`. The later page is newer.
- Languages: proposals 9 on `/solar-proposal-software`, the app 8 on `/solar-crm-software`.
- Price "from ₹0" on `/solar-design-software`, no free plan in the table on `/pricing`, a Free plan on `/refunds`.
- Guarantee of a vendor: ₹2.5 lakh for 5 years on `/blog/start-solar-business-india`, plus 90 days on `/blog/pm-surya-ghar-vendor-registration`.

