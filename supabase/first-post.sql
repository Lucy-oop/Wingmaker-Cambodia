-- =====================================================================
-- WingMaker Cambodia — the first blog post (Emirates open day in Phnom Penh)
-- ---------------------------------------------------------------------
-- Run ONCE, after setup.sql: SQL Editor → New query → paste → Run.
-- The post arrives as a DRAFT: open the editor (/admin → Blog), read it, then press Publish.
-- If a post with this address already exists, nothing changes.
-- (Written by scripts/first-post-sql.mjs from supabase/first-post.json; edit that file instead.)
-- =====================================================================
insert into public.blog_posts (slug, status, published_at, doc)
values (
  'emirates-cabin-crew-open-day-phnom-penh',
  'draft',
  '2026-12-14T09:00:00+07:00',
  $post${
  "category": "news",
  "author": "",
  "cover": "assets/blog/emirates-open-day.jpg",
  "coverAlt": {
    "en": "A flight attendant in a teal uniform standing on aircraft boarding stairs",
    "km": ""
  },
  "title": {
    "en": "Emirates cabin crew open day in Phnom Penh: how to get invited",
    "km": ""
  },
  "summary": {
    "en": "Emirates no longer lists its 22 December open day in Phnom Penh. How invitations work, what to bring, how the day runs, and the next open day nearby.",
    "km": ""
  },
  "body": {
    "en": "> Checked on 15 December 2026 against [Emirates Group Careers](https://www.emiratesgroupcareers.com/cabin-crew/). Emirates changes its event list often, so check the official page before you go.\n\nEmirates listed an invite-only cabin crew open day in Phnom Penh on 22 December at 9 AM, but on 15 December it no longer appears on Emirates' careers website. If Emirates has invited you, follow the instructions in your invitation. If not, apply online now: Emirates says it lets applicants know when it visits a city nearby.\n\n## The open day at a glance\n\n| Detail | What Emirates listed |\n| --- | --- |\n| Date and time | 22 December, 9 AM (no longer listed on 15 December) |\n| City | Phnom Penh, Cambodia |\n| Venue | Not shown on the public page |\n| Entry | By invitation only |\n| Next event nearby | Phuket, Thailand, 5 January, 9 AM, by invitation only |\n| How to get invited | Apply online on [Emirates Group Careers](https://www.emiratesgroupcareers.com/cabin-crew/) |\n\n## How to get an invitation\n\n1. Check that you meet every requirement in the next section.\n2. Open the official [Emirates Group Careers cabin crew page](https://www.emiratesgroupcareers.com/cabin-crew/) and press Apply. If your city is not listed, Emirates says it will tell you when it visits nearby.\n3. Complete the online application with an up-to-date CV in English. Put your hospitality or customer service experience where it is easy to find.\n4. Apply as early as you can. The page does not say when invitations are sent.\n\n## Who can apply\n\nEmirates lists these requirements for cabin crew:\n\n- At least 21 years old\n- At least 160 cm tall, and able to reach 212 cm\n- High school education (Grade 12) as a minimum\n- At least one year of hospitality or customer service experience\n- Fluent written and spoken English; other languages are an advantage\n- A team player\n- Able to meet the requirements for a UAE employment visa\n- No tattoos that show while wearing the uniform\n\n## What to bring on the day\n\n- **A valid ID** to enter. Without a passport, a national ID card or driving licence is accepted. Emirates asks for a passport only if you are selected.\n- **Digital copies on your phone** of your CV in English, your education certificate and, if you have one, your passport as a PDF.\n\n## How the day runs\n\nEmirates describes three stages:\n\n1. **Introduction.**\n2. **Assessment:** group activities and an online test at the venue.\n3. **Final interview:** questions about your motivation and your customer service experience.\n\nEmirates does not hold online assessment days, so you need to attend in person.\n\n## What Emirates says it offers\n\nFor new cabin crew (Grade II, Economy class), Emirates publishes these approximate figures:\n\n- A basic salary of about AED 4,980 a month\n- Flying pay of about AED 69.6 an hour, based on 80 to 100 flying hours a month\n- An average total of about AED 11,244 (about USD 3,061) a month\n- Free furnished shared accommodation, including utilities, and company transport to work\n- 30 days of leave a year, one free ticket home a year, and staff travel discounts\n- Medical and dental care\n\nTraining lasts seven and a half weeks in Dubai. Applicants pay for their own medical check before joining.\n\n## Watch out for fake job offers\n\nEmirates says any job offer that asks you for money is fraudulent. It never asks for payment, travel or visa fees, or bank details, and it publishes job offers only on its [official careers website](https://www.emiratesgroupcareers.com/recruitment-fraud/). Messages on WhatsApp, social media or personal email that claim to come from Emirates are likely to be fraud.\n\nEmirates lists no appointed recruitment agency for Cambodia, so apply only through its official website. WingMaker is a training school, not an Emirates recruiter.\n\n## Other open days nearby\n\nOn 15 December the same page lists one invite-only open day in the region: Phuket, Thailand, on 5 January at 9 AM. Emirates adds new dates often, so keep checking the official page.",
    "km": ""
  },
  "faq": [
    {
      "q": {
        "en": "Can I walk in without an invitation?",
        "km": ""
      },
      "a": {
        "en": "No. Emirates' open days are invite-only. Apply online first; only invited applicants can attend.",
        "km": ""
      }
    },
    {
      "q": {
        "en": "Do I need a passport to attend?",
        "km": ""
      },
      "a": {
        "en": "No. Emirates says a national ID card or driving licence is enough on the day, and it asks for a passport only if you are selected.",
        "km": ""
      }
    },
    {
      "q": {
        "en": "How old do I have to be?",
        "km": ""
      },
      "a": {
        "en": "At least 21 years old.",
        "km": ""
      }
    },
    {
      "q": {
        "en": "Does Emirates charge a fee to apply?",
        "km": ""
      },
      "a": {
        "en": "No. Emirates says it never asks applicants for money, and that any job offer asking for payment is fraudulent.",
        "km": ""
      }
    }
  ]
}$post$::jsonb
)
on conflict (slug) do nothing;
