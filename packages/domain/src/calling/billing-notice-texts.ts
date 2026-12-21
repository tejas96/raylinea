import type { BillingNotice } from '../commerce/billing-notices';
import { type PackLabel, UI_LANGUAGES, type UiLanguage } from '../format/languages';

/**
 * One billing notice as the platform texts it to an owner's phone (`M12-40`, `F1-38`): a
 * registered template, per language, with `{company}` and `{link}` slots.
 */
export interface BillingNoticeText {
  readonly text: PackLabel;
  /**
   * Read by nothing: no company keeps a launch price (`BM-42`). The India literal still carries
   * it, as `null`, because an api of the release before requires the key in every pack it parses
   * (`D396`).
   */
  readonly whileProtected?: PackLabel | null;
}

/**
 * The market's out-of-app stack for billing notices, SMS leg (`M12-40`). PARTIAL on purpose: a
 * notice whose template is not yet registered is absent, and its SMS does not go — in-app and push
 * carry the ladder meanwhile (`F1-38`, activation not scope).
 */
export type BillingNoticeTexts = Readonly<Partial<Record<BillingNotice, BillingNoticeText>>>;

/**
 * A notice's facts, then the one way out, joined in every language that registered both halves —
 * a language missing either half texts the English. `whileProtected` is `null` on every notice: an
 * api of the release before texts it to a company it thinks protected, so it must add nothing
 * (`D396`).
 */
function told(facts: PackLabel, way: PackLabel): BillingNoticeText {
  const joined: Partial<Record<UiLanguage, string>> = {};
  for (const language of UI_LANGUAGES) {
    const fact = facts[language];
    const out = way[language];
    if (fact !== undefined && out !== undefined) joined[language] = `${fact} ${out}`;
  }
  return { text: { ...joined, en: `${facts.en} ${way.en}` }, whileProtected: null };
}

const PAY_OR_UPDATE: PackLabel = {
  en: 'Pay or update your payment method: {link}',
  hi: 'भुगतान करें या भुगतान का तरीका बदलें: {link}',
  mr: 'पेमेंट करा किंवा पेमेंटची पद्धत बदला: {link}',
};

const PICK_A_PLAN: PackLabel = {
  en: 'Pick a plan to keep creating: {link}',
  hi: 'नया काम जारी रखने के लिए प्लान चुनें: {link}',
  mr: 'नवीन काम चालू ठेवण्यासाठी प्लॅन निवडा: {link}',
};

/**
 * India's texts. The day-4 text names the voice agent and team invites: the
 * set the matrix pauses at `past_due_metered_paused`, pinned by a test, so a matrix change fails
 * until this text is revised and registered again.
 */
export const IN_BILLING_NOTICE_TEXTS: BillingNoticeTexts = {
  payment_failed: told(
    {
      en: "Raylinea: the payment for {company}'s plan failed.",
      hi: 'Raylinea: {company} के प्लान का भुगतान विफल हो गया।',
      mr: 'Raylinea: {company} च्या प्लॅनचे पेमेंट अयशस्वी झाले.',
    },
    PAY_OR_UPDATE,
  ),
  payment_reminder: told(
    {
      en: "Raylinea: {company}'s plan payment is still due. Everything works for now.",
      hi: 'Raylinea: {company} के प्लान का भुगतान अभी बाकी है। अभी सब कुछ चल रहा है।',
      mr: 'Raylinea: {company} च्या प्लॅनचे पेमेंट अजून बाकी आहे. सध्या सर्व काही चालू आहे.',
    },
    PAY_OR_UPDATE,
  ),
  metered_paused: told(
    {
      en: "Raylinea: {company}'s plan is unpaid, so the voice agent and team invites are paused. Everything else still works.",
      hi: 'Raylinea: {company} के प्लान का भुगतान नहीं हुआ है, इसलिए वॉइस एजेंट और टीम आमंत्रण रुके हुए हैं। बाकी सब कुछ चल रहा है।',
      mr: 'Raylinea: {company} च्या प्लॅनचे पेमेंट झालेले नाही, म्हणून व्हॉइस एजंट आणि टीम आमंत्रणे थांबवली आहेत. बाकी सर्व काही चालू आहे.',
    },
    PAY_OR_UPDATE,
  ),
  final_warning: told(
    {
      en: "Raylinea: {company}'s plan halts within a day if it stays unpaid. Your data stays safe and readable.",
      hi: 'Raylinea: भुगतान न होने पर {company} का प्लान एक दिन के भीतर रुक जाएगा। आपका डेटा सुरक्षित रहेगा और पढ़ा जा सकेगा।',
      mr: 'Raylinea: पेमेंट न झाल्यास {company} चा प्लॅन एका दिवसात थांबेल. तुमचा डेटा सुरक्षित राहील आणि वाचता येईल.',
    },
    { en: 'Pay now: {link}', hi: 'अभी भुगतान करें: {link}', mr: 'आता पेमेंट करा: {link}' },
  ),
  halted: told(
    {
      en: "Raylinea: {company}'s plan is halted because it is unpaid. Reading, exports, customer links and billing still work.",
      hi: 'Raylinea: भुगतान न होने से {company} का प्लान रुक गया है। पढ़ना, एक्सपोर्ट, ग्राहक लिंक और बिलिंग अब भी चलते हैं।',
      mr: 'Raylinea: पेमेंट न झाल्याने {company} चा प्लॅन थांबला आहे. वाचणे, एक्सपोर्ट, ग्राहक लिंक आणि बिलिंग अजूनही चालू आहेत.',
    },
    {
      en: 'Reactivate with one payment: {link}',
      hi: 'एक भुगतान से दोबारा शुरू करें: {link}',
      mr: 'एका पेमेंटने पुन्हा सुरू करा: {link}',
    },
  ),
  win_back: told(
    {
      en: "Raylinea: {company}'s data is safe and readable.",
      hi: 'Raylinea: {company} का डेटा सुरक्षित है और पढ़ा जा सकता है।',
      mr: 'Raylinea: {company} चा डेटा सुरक्षित आहे आणि वाचता येतो.',
    },
    {
      en: "Reactivate any time with one payment, at today's prices: {link}",
      hi: 'कभी भी एक भुगतान से, आज की कीमत पर, दोबारा शुरू करें: {link}',
      mr: 'कधीही एका पेमेंटने, आजच्या किमतीवर, पुन्हा सुरू करा: {link}',
    },
  ),
  trial_half_way: told(
    {
      en: "Raylinea: {company}'s free trial has 7 days left.",
      hi: 'Raylinea: {company} के फ्री ट्रायल में 7 दिन बाकी हैं।',
      mr: 'Raylinea: {company} च्या फ्री ट्रायलचे 7 दिवस बाकी आहेत.',
    },
    PICK_A_PLAN,
  ),
  trial_ending: told(
    {
      en: "Raylinea: {company}'s free trial ends in 2 days.",
      hi: 'Raylinea: {company} का फ्री ट्रायल 2 दिन में खत्म होगा।',
      mr: 'Raylinea: {company} ची फ्री ट्रायल 2 दिवसांत संपेल.',
    },
    PICK_A_PLAN,
  ),
  trial_ended: told(
    {
      en: "Raylinea: {company}'s free trial has ended. Your data stays safe and readable.",
      hi: 'Raylinea: {company} का फ्री ट्रायल खत्म हो गया है। आपका डेटा सुरक्षित है और पढ़ा जा सकता है।',
      mr: 'Raylinea: {company} ची फ्री ट्रायल संपली आहे. तुमचा डेटा सुरक्षित आहे आणि वाचता येतो.',
    },
    PICK_A_PLAN,
  ),
};
