/* =========================================================
   WingMaker Cambodia — SITE SETTINGS
   ---------------------------------------------------------
   This is the only file the admin needs to edit to update
   the intake class and which programs are shown.
   Save the file and refresh the website to see the change.
   ========================================================= */
window.SITE_CONFIG = {

  /* ---- Programs -----------------------------------------
     For each program, choose one:
       'open'         shown, students can enroll
       'coming-soon'  shown with a "Coming soon" badge, enrolling turned off
       'hidden'       not shown on the website at all            */
  programs: {
    offline: 'open',          // In-class program (Phnom Penh campus)
    online: 'coming-soon',    // Online program
  },

  /* ---- Next intake class --------------------------------
     date: year-month-day. The site formats it in English and Khmer. */
  intake: {
    date: '2026-12-15',
    days:     { en: 'Tue & Fri',     km: 'អង្គារ និង សុក្រ' },
    time:     { en: '1:30–4:30 PM',  km: '១:៣០–៤:៣០ រសៀល' },
    duration: { en: '5 weeks',       km: '៥ សប្តាហ៍' },
  },

  /* ---- Enrollment forms (Google Forms) ------------------
     Paste the Google Form link for each program. Either the full
     "https://docs.google.com/forms/d/e/…/viewform" link or a forms.gle
     short link works. While a link is empty, the Enroll button shows
     Telegram / WhatsApp / phone instead.                           */
  enrollForms: {
    offline: 'https://docs.google.com/forms/d/e/1FAIpQLSfCgwLtJNejt1PnfTpUTCUI--nsgzeuPdAmTqlHY64_-aVx_Q/viewform',
    online: '',   // add the online form when that program opens
  },
};
