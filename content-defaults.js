/* =========================================================
   WingMaker Cambodia — DEFAULT SITE CONTENT
   ---------------------------------------------------------
   This is the content the website shows when nothing has been
   saved in the CMS yet (or the CMS cannot be reached).
   Staff edit content at /admin; anything saved there replaces
   the matching section below. Most text has an English (en)
   and a Khmer (km) version; an empty km falls back to English.
   ========================================================= */
window.SITE_DEFAULTS = {

  /* ---- settings ----
     Which programs show, the next intake class, and the Google Form links.
     programs: 'open' | 'coming-soon' | 'hidden'.  intake.date: year-month-day. */
  settings: {
    programs: { offline: 'open', online: 'coming-soon' },
    intake: {
      date: '2026-12-15',
      days: { en: 'Tue & Fri', km: 'អង្គារ និង សុក្រ' },
      time: { en: '1:30–4:30 PM', km: '១:៣០–៤:៣០ រសៀល' },
      duration: { en: '5 weeks', km: '៥ សប្តាហ៍' },
    },
    enrollForms: { offline: 'https://docs.google.com/forms/d/e/1FAIpQLSfCgwLtJNejt1PnfTpUTCUI--nsgzeuPdAmTqlHY64_-aVx_Q/viewform', online: '' },
  },

  /* ---- programs ----
     Program details. Every text has an English (en) and Khmer (km) version. */
  programs: {
    offline: {
      num: { en: 'Program 01', km: 'កម្មវិធី ០១' },
      label: { en: 'In-class program', km: 'កម្មវិធីរៀនក្នុងថ្នាក់' },
      title: { en: 'Offline Cabin Crew Preparation Program', km: 'កម្មវិធីត្រៀមខ្លួនជាបុគ្គលិកបម្រើការលើយន្តហោះ (ក្នុងថ្នាក់)' },
      tag: { en: 'Practice in Person. Perform with Confidence.', km: 'អនុវត្តផ្ទាល់។ បង្ហាញខ្លួនដោយទំនុកចិត្ត។' },
      desc: { en: 'An intensive classroom-based training program that focuses on practical skills, professional presentation and real-life airline recruitment simulations.', km: 'កម្មវិធីបណ្តុះបណ្តាលយ៉ាងយកចិត្តទុកដាក់ក្នុងថ្នាក់រៀន ដែលផ្តោតលើជំនាញអនុវត្ត ការបង្ហាញខ្លួនប្រកបដោយវិជ្ជាជីវៈ និងការក្លែងធ្វើការជ្រើសរើសបុគ្គលិករបស់ក្រុមហ៊ុនអាកាសចរណ៍ដូចការពិត។' },
      format: { en: 'Face-to-face classroom training', km: 'ការបណ្តុះបណ្តាលផ្ទាល់ក្នុងថ្នាក់រៀន' },
      duration: { en: '5 weeks', km: '៥ សប្តាហ៍' },
      type: { en: 'Instructor-led lessons and practical workshops', km: 'មេរៀនដឹកនាំដោយគ្រូ និងសិក្ខាសាលាអនុវត្ត' },
      materials: { en: 'Printed notes, worksheets and training activities', km: 'ឯកសារបោះពុម្ព សន្លឹកកិច្ចការ និងសកម្មភាពហ្វឹកហាត់' },
      learn: [
        { en: 'Aviation industry knowledge and cabin crew responsibilities', km: 'ចំណេះដឹងអំពីវិស័យអាកាសចរណ៍ និងតួនាទីរបស់បុគ្គលិកបម្រើការលើយន្តហោះ' },
        { en: 'English communication and speaking practice', km: 'ការទំនាក់ទំនង និងការហាត់និយាយភាសាអង់គ្លេស' },
        { en: 'Professional grooming, posture and body language', km: 'ការតុបតែងខ្លួន ឥរិយាបថ និងភាសាកាយវិការប្រកបដោយវិជ្ជាជីវៈ' },
        { en: 'Customer service and passenger interaction role-play', km: 'ការដើរតួអំពីសេវាកម្មអតិថិជន និងការទំនាក់ទំនងជាមួយអ្នកដំណើរ' },
        { en: 'CV preparation and airline application guidance', km: 'ការរៀបចំ CV និងការណែនាំអំពីការដាក់ពាក្យ' },
        { en: 'Face-to-face airline interview simulations', km: 'ការក្លែងធ្វើសម្ភាសន៍ផ្ទាល់ ដូចក្រុមហ៊ុនអាកាសចរណ៍' },
        { en: 'Group discussions and assessment-day practice', km: 'ការពិភាក្សាជាក្រុម និងការហាត់សមសម្រាប់ថ្ងៃវាយតម្លៃ' },
      ],
      benefits: [
        { en: 'Direct instructor support', km: 'ការគាំទ្រផ្ទាល់ពីគ្រូ' },
        { en: 'Hands-on practical training', km: 'ការហ្វឹកហាត់អនុវត្តជាក់ស្តែង' },
        { en: 'Professional grooming practice', km: 'ការហាត់តុបតែងខ្លួនប្រកបដោយវិជ្ជាជីវៈ' },
        { en: 'Realistic interview simulations', km: 'ការក្លែងធ្វើសម្ភាសន៍ដូចការពិត' },
        { en: 'Personal performance feedback', km: 'មតិកែលម្អផ្ទាល់ខ្លួនលើការអនុវត្ត' },
        { en: 'Confidence-building activities', km: 'សកម្មភាពកសាងទំនុកចិត្ត' },
      ],
      cta: { en: 'Enroll in the in-class program', km: 'ចុះឈ្មោះកម្មវិធីរៀនក្នុងថ្នាក់' },
    },
    online: {
      num: { en: 'Program 02', km: 'កម្មវិធី ០២' },
      label: { en: 'Online program', km: 'កម្មវិធីអនឡាញ' },
      title: { en: 'Online Cabin Crew Preparation Program', km: 'កម្មវិធីត្រៀមខ្លួនជាបុគ្គលិកបម្រើការលើយន្តហោះ (អនឡាញ)' },
      tag: { en: 'Learn Anywhere. Prepare with Confidence.', km: 'រៀនគ្រប់ទីកន្លែង។ ត្រៀមខ្លួនដោយទំនុកចិត្ត។' },
      desc: { en: 'A flexible online training program for aspiring cabin crew candidates who want to prepare for airline recruitment from home.', km: 'កម្មវិធីបណ្តុះបណ្តាលអនឡាញដែលអាចបត់បែនបាន សម្រាប់បេក្ខជនដែលចង់ត្រៀមខ្លួនសម្រាប់ការជ្រើសរើសបុគ្គលិករបស់ក្រុមហ៊ុនអាកាសចរណ៍ពីផ្ទះ។' },
      format: { en: 'Online classes via Zoom / Google Meet', km: 'ថ្នាក់អនឡាញតាម Zoom / Google Meet' },
      duration: { en: '5 weeks', km: '៥ សប្តាហ៍' },
      type: { en: 'Live online sessions and recorded lessons', km: 'វគ្គផ្ទាល់តាមអនឡាញ និងមេរៀនថតទុក' },
      materials: { en: 'Digital notes, worksheets and practice exercises', km: 'ឯកសារឌីជីថល សន្លឹកកិច្ចការ និងលំហាត់អនុវត្ត' },
      learn: [
        { en: 'Introduction to the aviation industry and cabin crew responsibilities', km: 'សេចក្តីផ្តើមអំពីវិស័យអាកាសចរណ៍ និងតួនាទីរបស់បុគ្គលិកបម្រើការលើយន្តហោះ' },
        { en: 'English communication and speaking skills', km: 'ជំនាញទំនាក់ទំនង និងការនិយាយភាសាអង់គ្លេស' },
        { en: 'Cabin crew grooming and professional personality', km: 'ការតុបតែងខ្លួន និងបុគ្គលិកលក្ខណៈប្រកបដោយវិជ្ជាជីវៈ' },
        { en: 'Customer service and passenger handling', km: 'សេវាកម្មអតិថិជន និងការយកចិត្តទុកដាក់អ្នកដំណើរ' },
        { en: 'Airline CV and application preparation', km: 'ការរៀបចំ CV និងពាក្យសុំការងារអាកាសចរណ៍' },
        { en: 'Airline interview questions and answers', km: 'សំណួរ និងចម្លើយសម្ភាសន៍របស់ក្រុមហ៊ុនអាកាសចរណ៍' },
        { en: 'Group discussion and online mock interviews', km: 'ការពិភាក្សាជាក្រុម និងការសម្ភាសន៍សាកល្បងតាមអនឡាញ' },
      ],
      benefits: [
        { en: 'Flexible learning schedule', km: 'កាលវិភាគសិក្សាបត់បែន' },
        { en: 'Learn from any location', km: 'រៀនពីគ្រប់ទីកន្លែង' },
        { en: 'Instructor guidance and feedback', km: 'ការណែនាំ និងមតិកែលម្អពីគ្រូ' },
        { en: 'Recorded lessons for revision', km: 'មេរៀនថតទុកសម្រាប់រំលឹក' },
        { en: 'Interview preparation and practice', km: 'ការត្រៀម និងហាត់សមសម្ភាសន៍' },
      ],
      cta: { en: 'Enroll in the online program', km: 'ចុះឈ្មោះកម្មវិធីអនឡាញ' },
    },
  },

  /* ---- schedule ----
     Class schedule rows. */
  schedule: [
    {
      day: { en: 'Tue – Fri', km: 'អង្គារ – សុក្រ' },
      time: { en: '9:30 AM – 12:30 PM', km: '' },
      tag: { en: 'Morning', km: 'ពេលព្រឹក' },
    },
    {
      day: { en: 'Tue – Fri', km: 'អង្គារ – សុក្រ' },
      time: { en: '1:30 PM – 4:30 PM', km: '' },
      tag: { en: 'Afternoon', km: 'ពេលរសៀល' },
    },
    {
      day: { en: 'Weekends', km: 'ចុងសប្តាហ៍' },
      time: { en: '9:30 AM – 4:30 PM', km: '' },
      tag: { en: 'Sat / Sun', km: 'សៅរ៍ / អាទិត្យ' },
    },
  ],

  /* ---- team ----
     Team members, in the order they appear.
     photoFit: '' | 'pad' | 'full'.  avatarFocus: '' | 'middle' | 'low' (where the face sits in the small round photo).
     badgeLabel: a new line (\n) starts the second line of the badge. */
  team: [
    {
      name: 'Sein Ma Ma (Sein)',
      tabName: 'Sein Ma Ma',
      short: 'Sein',
      photo: 'assets/team-sein.webp',
      photoFit: 'pad',
      avatarFocus: '',
      tab: { en: 'Founder', km: 'ស្ថាបនិក' },
      role: { en: 'Founder & Trainer', km: 'ស្ថាបនិក និងគ្រូបង្វឹក' },
      chips: [
        { en: 'Aviation Training Professional', km: 'អ្នកជំនាញបណ្តុះបណ្តាលអាកាសចរណ៍' },
        { en: 'IATA certified', km: 'ទទួលវិញ្ញាបនបត្រ IATA' },
      ],
      bio: { en: 'Over 20 years of international aviation experience, specializing in cabin crew operations, training management, safety, service excellence and professional development.', km: 'បទពិសោធន៍អាកាសចរណ៍អន្តរជាតិជាង ២០ ឆ្នាំ ដោយមានជំនាញលើប្រតិបត្តិការបុគ្គលិកបម្រើលើយន្តហោះ ការគ្រប់គ្រងការបណ្តុះបណ្តាល សុវត្ថិភាព ឧត្តមភាពនៃសេវាកម្ម និងការអភិវឌ្ឍវិជ្ជាជីវៈ។' },
      creds: [
        { en: 'Instructional Design (IATA, Geneva)', km: 'ការរចនាកម្មវិធីបណ្តុះបណ្តាល (IATA, ទីក្រុងហ្សឺណែវ)' },
        { en: 'Crew Resource Management Instructor (IATA, UK)', km: 'គ្រូបង្វឹក Crew Resource Management (IATA, ចក្រភពអង់គ្លេស)' },
        { en: 'Safety & Emergency Procedures Instructor', km: 'គ្រូបង្វឹកនីតិវិធីសុវត្ថិភាព និងគ្រាអាសន្ន' },
        { en: 'First Aid Instructor', km: 'គ្រូបង្វឹកជំនួយសង្គ្រោះបឋម' },
        { en: 'Cabin Crew Training Management & Leadership', km: 'ការគ្រប់គ្រង និងភាពជាអ្នកដឹកនាំក្នុងការបណ្តុះបណ្តាលបុគ្គលិកបម្រើលើយន្តហោះ' },
      ],
      spec: { en: 'Cabin crew interview coaching, professional development & aviation training', km: 'ការបង្វឹកសម្ភាសន៍បុគ្គលិកបម្រើលើយន្តហោះ ការអភិវឌ្ឍវិជ្ជាជីវៈ និងការបណ្តុះបណ្តាលអាកាសចរណ៍' },
      badgeNum: '20',
      badgeLabel: { en: '+ years in\naviation', km: '+ ឆ្នាំ\nក្នុងវិស័យអាកាសចរណ៍' },
    },
    {
      name: 'Su Htra',
      tabName: '',
      short: 'Su Htra',
      photo: 'assets/team-su-htra.webp',
      photoFit: '',
      avatarFocus: '',
      tab: { en: 'Co-Founder', km: 'សហស្ថាបនិក' },
      role: { en: 'Co-Founder & Trainer', km: 'សហស្ថាបនិក និងគ្រូបង្វឹក' },
      chips: [
        { en: 'Qatar Airways', km: '' },
        { en: 'IATA certified', km: 'ទទួលវិញ្ញាបនបត្រ IATA' },
        { en: 'ATO trainer', km: 'គ្រូបង្វឹក ATO' },
      ],
      bio: {
        en: '21+ years at 5-star airlines like Qatar Airways, other airlines and an Approved Training Organization (ATO). IATA-certified, and an expert in training & development, customer service and safety.',
        km: 'បទពិសោធន៍ជាង ២១ ឆ្នាំ នៅក្រុមហ៊ុនអាកាសចរណ៍លំដាប់ ៥ ផ្កាយ ដូចជា Qatar Airways ក្រុមហ៊ុនអាកាសចរណ៍ផ្សេងទៀត និងអង្គការបណ្តុះបណ្តាលដែលមានការអនុញ្ញាត (ATO)។ ទទួលវិញ្ញាបនបត្រ IATA និងជាអ្នកជំនាញផ្នែកបណ្តុះបណ្តាល និងអភិវឌ្ឍន៍ សេវាអតិថិជន និងសុវត្ថិភាព។',
      },
      creds: [
        { en: 'IATA-certified Crew Resource Management Instructor (Singapore)', km: 'គ្រូបង្វឹក Crew Resource Management ទទួលវិញ្ញាបនបត្រ IATA (សិង្ហបុរី)' },
        { en: 'Aircrew Safety & Emergency Procedures instructor (UK)', km: 'គ្រូបង្វឹកនីតិវិធីសុវត្ថិភាព និងគ្រាអាសន្នសម្រាប់នាវិក (ចក្រភពអង់គ្លេស)' },
      ],
      spec: { en: 'Training & development, customer service & airline safety', km: 'ការបណ្តុះបណ្តាល ការអភិវឌ្ឍ សេវាអតិថិជន និងសុវត្ថិភាពអាកាសចរណ៍' },
      badgeNum: '21',
      badgeLabel: { en: '+ years\nflying & training', km: '+ ឆ្នាំ\nនៃការហោះហើរ និងការបណ្តុះបណ្តាល' },
    },
    {
      name: 'Khaing Wathan',
      tabName: '',
      short: 'Khaing',
      photo: 'assets/team-khaing.webp',
      photoFit: '',
      avatarFocus: '',
      tab: { en: 'Recruitment', km: 'ការជ្រើសរើស' },
      role: { en: 'Aviation Recruitment Consultant', km: 'ទីប្រឹក្សាជ្រើសរើសបុគ្គលិកអាកាសចរណ៍' },
      chips: [
        { en: 'Qatar Airways', km: '' },
        { en: 'Global recruiter', km: 'អ្នកជ្រើសរើសបុគ្គលិកសកល' },
      ],
      bio: { en: '16+ years at Qatar Airways, including 10 years as Cabin Services Director (Onboard Manager) and 2.5 years as a Global Recruitment Specialist.', km: 'បទពិសោធន៍ជាង ១៦ ឆ្នាំ នៅ Qatar Airways រួមទាំង ១០ ឆ្នាំជា Cabin Services Director (អ្នកគ្រប់គ្រងលើយន្តហោះ) និង ២.៥ ឆ្នាំជាអ្នកជំនាញជ្រើសរើសបុគ្គលិកសកល។' },
      creds: [
        { en: 'CV screening & candidate selection', km: 'ការពិនិត្យ CV និងការជ្រើសរើសបេក្ខជន' },
        { en: 'Group assessments & final interviews', km: 'ការវាយតម្លៃជាក្រុម និងការសម្ភាសន៍ចុងក្រោយ' },
        { en: 'Grooming evaluations & onboarding', km: 'ការវាយតម្លៃរូបរាង និងការណែនាំបុគ្គលិកថ្មី' },
        { en: 'Cabin crew operations & service excellence', km: 'ប្រតិបត្តិការបុគ្គលិកបម្រើលើយន្តហោះ និងឧត្តមភាពនៃសេវាកម្ម' },
      ],
      spec: { en: 'Airline recruitment & assessment', km: 'ការជ្រើសរើស និងវាយតម្លៃបុគ្គលិកអាកាសចរណ៍' },
      badgeNum: '16',
      badgeLabel: { en: '+ years\nflying', km: '+ ឆ្នាំ\nនៃការហោះហើរ' },
    },
    {
      name: 'Ian Davies',
      tabName: '',
      short: 'Ian',
      photo: 'assets/team-ian.webp',
      photoFit: 'full',
      avatarFocus: '',
      tab: { en: 'Trainer', km: 'គ្រូបង្វឹក' },
      role: { en: 'Trainer', km: 'គ្រូបង្វឹក' },
      chips: [
        { en: 'SE Asia · UK · Middle East', km: 'អាស៊ីអាគ្នេយ៍ · ចក្រភពអង់គ្លេស · មជ្ឈិមបូព៌ា' },
        { en: 'NLP Master', km: 'អ្នកជំនាញ NLP កម្រិតខ្ពស់' },
      ],
      bio: { en: '20+ years as a teacher, coach and trainer across South-East Asia, the UK and the Middle East. Co-Founder & Director of Team Thinking Asia.', km: 'បទពិសោធន៍ជាង ២០ ឆ្នាំ ជាគ្រូបង្រៀន គ្រូបង្វឹក និងអ្នកបណ្តុះបណ្តាល នៅអាស៊ីអាគ្នេយ៍ ចក្រភពអង់គ្លេស និងមជ្ឈិមបូព៌ា។ សហស្ថាបនិក និងនាយកនៃ Team Thinking Asia។' },
      creds: [
        { en: 'B.Ed (Hons), Liverpool John Moores University', km: 'B.Ed (Hons) សាកលវិទ្យាល័យ Liverpool John Moores' },
        { en: 'NeuroLeadership Institute Brain Based Coach', km: 'Brain Based Coach នៃ NeuroLeadership Institute' },
        { en: 'Master Practitioner of NLP', km: 'Master Practitioner ផ្នែក NLP' },
      ],
      spec: { en: 'Communication, teamwork & leadership', km: 'ការទំនាក់ទំនង ការងារជាក្រុម និងភាពជាអ្នកដឹកនាំ' },
      badgeNum: '20',
      badgeLabel: { en: '+ years\ntraining', km: '+ ឆ្នាំ\nនៃការបណ្តុះបណ្តាល' },
    },
    {
      name: 'Derek',
      tabName: '',
      short: '',
      photo: 'assets/team-derek.webp',
      photoFit: '',
      avatarFocus: '',
      tab: { en: 'Creative', km: 'ច្នៃប្រឌិត' },
      role: { en: 'Creative team', km: 'ក្រុមច្នៃប្រឌិត' },
      chips: [
        { en: 'Social Media & Creative Management', km: 'ការគ្រប់គ្រងបណ្តាញសង្គម និងការច្នៃប្រឌិត' },
      ],
      bio: {
        en: 'Derek oversees WingMaker’s digital marketing, social media presence, brand communication, and promotional activities. He is responsible for developing engaging content, increasing brand awareness, and connecting WingMaker with aspiring cabin crew and hospitality professionals through various digital platforms.',
        km: 'ដេរិកទទួលខុសត្រូវលើទីផ្សារឌីជីថល វត្តមានលើបណ្តាញសង្គម ការទំនាក់ទំនងម៉ាក និងសកម្មភាពផ្សព្វផ្សាយរបស់ WingMaker។ គាត់បង្កើតមាតិកាទាក់ទាញ បង្កើនការស្គាល់ម៉ាក និងភ្ជាប់ WingMaker ជាមួយអ្នកប្រាថ្នាធ្វើជាបុគ្គលិកបម្រើការលើយន្តហោះ និងអ្នកជំនាញបដិសណ្ឋារកិច្ច តាមរយៈវេទិកាឌីជីថលផ្សេងៗ។',
      },
      creds: [],
      spec: { en: '', km: '' },
      badgeNum: '',
      badgeLabel: { en: '', km: '' },
    },
    {
      name: 'Lisa',
      tabName: '',
      short: '',
      photo: 'assets/team-liza.webp',
      photoFit: '',
      avatarFocus: 'low',
      tab: { en: 'Admin', km: 'រដ្ឋបាល' },
      role: { en: 'Student support', km: 'ជំនួយសិក្ខាកាម' },
      chips: [
        { en: 'Admin & Customer Service Assistant', km: 'ជំនួយការរដ្ឋបាល និងសេវាអតិថិជន' },
      ],
      bio: {
        en: 'Lisa oversees daily administrative activities, student enquiries, registration, and training coordination. She is dedicated to providing friendly and professional support, ensuring that every student receives a smooth and positive experience throughout their journey with WingMaker.',
        km: 'លីសាគ្រប់គ្រងសកម្មភាពរដ្ឋបាលប្រចាំថ្ងៃ ការសាកសួររបស់សិស្ស ការចុះឈ្មោះ និងការសម្របសម្រួលការបណ្តុះបណ្តាល។ នាងយកចិត្តទុកដាក់ផ្តល់ការគាំទ្រប្រកបដោយភាពរួសរាយ និងវិជ្ជាជីវៈ ដើម្បីឱ្យសិស្សគ្រប់រូបទទួលបានបទពិសោធន៍រលូន និងវិជ្ជមាន ពេញមួយដំណើររបស់ពួកគេជាមួយ WingMaker។',
      },
      creds: [],
      spec: { en: '', km: '' },
      badgeNum: '',
      badgeLabel: { en: '', km: '' },
    },
  ],

  /* ---- airlines ----
     Airline recruitment listings.
     status: 'open' (recruiting now) | 'upcoming' (dates announced) | 'watch' (no dates yet).
     region: 'me' (Middle East) | 'asia'.  dates: year-month-day; past dates are struck through automatically. */
  airlines: [
    {
      name: 'Emirates',
      code: 'EK',
      region: 'me',
      status: 'open',
      base: 'Based in Dubai, UAE',
      note: '',
      role: 'Cabin Crew recruitment in Southeast Asia. <b>Invitation only:</b> apply online first and wait for an invitation before you attend.',
      url: 'https://www.emiratesgroupcareers.com/cabin-crew/',
      urlLabel: 'Apply on Emirates Group Careers',
      checked: 'Nov 2026',
      dates: [
        { date: '2026-12-07', city: 'Kuala Lumpur', country: 'Malaysia', note: 'Invitation only' },
        { date: '2026-12-09', city: 'Singapore', country: 'Singapore', note: 'Invitation only' },
        { date: '2026-12-21', city: 'Jakarta', country: 'Indonesia', note: 'Invitation only' },
      ],
      reqs: [
        { icon: 'age', title: '21+', detail: 'Minimum age' },
        { icon: 'height', title: '160 cm', detail: 'Minimum height' },
        { icon: 'edu', title: 'Diploma', detail: 'High school, minimum' },
        { icon: 'lang', title: 'English', detail: 'Fluent, spoken & written' },
        { icon: 'team', title: 'Teamwork', detail: 'Strong communication skills' },
        { icon: 'tattoo', title: 'No tattoos', detail: 'None visible' },
        { icon: 'visa', title: 'UAE visa', detail: 'Must be eligible' },
      ],
    },
    {
      name: 'Vietjet Air',
      code: 'VJ',
      region: 'asia',
      status: 'watch',
      base: 'Based in Ho Chi Minh City, Vietnam',
      note: 'Cabin crew recruitment days are posted on the careers site.',
      role: '',
      url: 'https://careers.vietjetair.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'flydubai',
      code: 'FZ',
      region: 'me',
      status: 'watch',
      base: 'Based in Dubai, UAE',
      note: 'Cabin crew open days are announced on the careers site.',
      role: '',
      url: 'https://careers.flydubai.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'AirAsia',
      code: 'AK',
      region: 'asia',
      status: 'watch',
      base: 'Bases across Southeast Asia',
      note: 'Walk-in interviews are announced on the careers site.',
      role: '',
      url: 'https://careers.airasia.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'Qatar Airways',
      code: 'QR',
      region: 'me',
      status: 'watch',
      base: 'Based in Doha, Qatar',
      note: 'Open days are announced on the careers portal.',
      role: '',
      url: 'https://careers.qatarairways.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'Etihad Airways',
      code: 'EY',
      region: 'me',
      status: 'watch',
      base: 'Based in Abu Dhabi, UAE',
      note: 'Recruitment events are posted on the careers site.',
      role: '',
      url: 'https://careers.etihad.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'Riyadh Air',
      code: 'RX',
      region: 'me',
      status: 'watch',
      base: 'Based in Riyadh, Saudi Arabia',
      note: 'Cabin crew recruitment events are announced on the careers site.',
      role: '',
      url: 'https://www.riyadhair.com/en/careers/cabin-crew',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
    {
      name: 'Cathay Pacific',
      code: 'CX',
      region: 'asia',
      status: 'watch',
      base: 'Based in Hong Kong',
      note: 'Online applications open periodically.',
      role: '',
      url: 'https://careers.cathaypacific.com/',
      urlLabel: '',
      checked: '',
      dates: [],
      reqs: [],
    },
  ],

  /* ---- gallery ----
     Activities gallery. The first photo is the large tile. */
  gallery: [
    {
      src: 'assets/classroom.webp',
      alt: 'A trainer leading a role-play session with students around a meeting table',
      caption: { en: 'Role-play practice', km: 'ហ្វឹកហាត់សម្តែងតួនាទី' },
    },
    {
      src: 'assets/guest-speaker.webp',
      alt: 'Guest trainer Ian Davies speaking with students during a training session',
      caption: { en: 'Guest speaker session', km: 'វគ្គវាគ្មិនកិត្តិយស' },
    },
    {
      src: 'assets/workshop.webp',
      alt: 'Visitors adding notes to a wing-shaped vision board on open day',
      caption: { en: 'Open day', km: 'ថ្ងៃបើកចំហ' },
    },
    {
      src: 'assets/partnership.webp',
      alt: 'Presenting WingMaker\'s partnerships to students',
      caption: { en: 'Partnership launch', km: 'ពិធីប្រកាសភាពជាដៃគូ' },
    },
    {
      src: 'assets/meet-cofounder.webp',
      alt: 'Introducing the WingMaker co-founder at an event',
      caption: { en: 'Meet the co-founder', km: 'ជួបសហស្ថាបនិក' },
    },
    {
      src: 'assets/event-wall.webp',
      alt: 'A visitor writing on the WingMaker event wall',
      caption: { en: 'Event wall', km: 'ជញ្ជាំងព្រឹត្តិការណ៍' },
    },
    {
      src: 'assets/activity-lego.webp',
      alt: 'Trainees in WingMaker polos holding the small Lego scenes they built',
      caption: { en: 'Building with Lego', km: 'សាងសង់ជាមួយ Lego' },
    },
    {
      src: 'assets/activity-spaghetti.webp',
      alt: 'Trainees laughing as they build a tower from spaghetti and marshmallows',
      caption: { en: 'Spaghetti challenge', km: 'បញ្ហាប្រឈមស្ពាហ្គេតទី' },
    },
    {
      src: 'assets/activity-team.webp',
      alt: 'The WingMaker trainer and trainees standing together in the classroom',
      caption: { en: 'Trainer & trainees', km: 'គ្រូបង្វឹក និងសិក្ខាកាម' },
    },
  ],

  /* ---- partners ----
     Partner cards. */
  partners: [
    {
      name: 'Phoenix Beauty Center',
      logo: 'assets/partner-phoenix.webp',
      role: { en: 'Beauty & grooming partner', km: 'ដៃគូផ្នែកសម្ផស្ស និងការតុបតែងខ្លួន' },
    },
    {
      name: 'Prince Smile Dental Clinic',
      logo: 'assets/partner-prince-smile.webp',
      role: { en: 'Dental care partner', km: 'ដៃគូផ្នែកថែទាំធ្មេញ' },
    },
  ],

  /* ---- contact ----
     Contact details and social links used across the page. */
  contact: {
    phone: '+855 96 441 6322',
    email: 'admin@wingmaker-kh.com',
    address: 'Condo 56, 484th Street, 7 Boeng Trabaek, Chamkar Mon, Phnom Penh 12306',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Condo+56+484+Street+Boeng+Trabaek+Chamkar+Mon+Phnom+Penh',
    telegram: 'https://t.me/wingmakerkh',
    messenger: 'https://m.me/wingmakercambodia',
    facebook: 'https://www.facebook.com/search/top?q=WingMaker%20Cambodia',
    instagram: 'https://www.instagram.com/wingmakercambodia',
    tiktok: 'https://www.tiktok.com/@wingmakercambodia',
  },

  /* ---- seo ----
     Search & sharing: the page title and description Google shows, the picture social apps
     show when the site is shared, and the business details for Google Maps and AI search.
     The publish step (scripts/build.mjs) writes these into every page.
     The Khmer title and description are drafts: have a native speaker check them. */
  seo: {
    title: {
      en: 'Cabin Crew Training in Phnom Penh | WingMaker Cambodia',
      km: 'វគ្គបណ្តុះបណ្តាលបុគ្គលិកបម្រើការលើយន្តហោះ នៅភ្នំពេញ | WingMaker Cambodia',
    },
    description: {
      en: 'Cabin crew interview and assessment training in Phnom Penh, in class or online, led by aviation professionals with 20+ years of international airline experience.',
      km: 'វគ្គត្រៀមសម្ភាសន៍ និងថ្ងៃវាយតម្លៃ សម្រាប់បុគ្គលិកបម្រើការលើយន្តហោះ នៅភ្នំពេញ រៀនក្នុងថ្នាក់ ឬអនឡាញ ដឹកនាំដោយអ្នកជំនាញអាកាសចរណ៍ ដែលមានបទពិសោធន៍អាកាសចរណ៍អន្តរជាតិជាង ២០ ឆ្នាំ។',
    },
    shareImage: 'assets/share.jpg',
    shareAlt: 'Two cabin crew in navy uniforms in front of an airliner',
    business: {
      street: 'Condo 56, 484th Street, 7 Boeng Trabaek',
      district: 'Chamkar Mon',
      city: 'Phnom Penh',
      postalCode: '12306',
      lat: '',        // map position, for example 11.5449 (leave empty until checked on Google Maps)
      lng: '',
      hours: [],      // opening hours: [{ days: 'Mo-Fr', opens: '09:00', closes: '17:00' }]
    },
  },

  /* ---- text ----
     Changes to other page text, by data-i18n key: { 'hero.lead': { en: '…', km: '…' } }. */
  text: {},
};
