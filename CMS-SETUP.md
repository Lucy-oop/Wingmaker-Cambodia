# WingMaker website editor (CMS): setup and use

The website has an editor at **`/admin/`** (your website address followed by `/admin/`).
Staff sign in there and change the website without touching any code:

| Screen in the editor | What it changes on the website |
| --- | --- |
| Courses & intake | Next intake date and times, the two program descriptions, enrol form links, class schedule |
| Team | The people in "Meet the team": photo, role, bio, credentials |
| Airline jobs | The airline recruitment list: status, assessment days, requirements, apply links |
| Blog | Articles at `/blog/`, each with its own page |
| Activity photos | The photo gallery and captions |
| Partners | Partner cards |
| Contact & social | Phone, email, address, map, Telegram, Messenger, Facebook, Instagram, TikTok |
| Search & sharing | The title and description Google shows, the picture shown when the site is shared, the address and opening hours search engines read |
| Other page text | Every other heading, paragraph and button label |
| Publishing | Whether automatic publishing works, and a "Rebuild the website now" button (owners only) |
| Staff logins | Who is allowed to sign in (owners only) |

Everything can be written in English and Khmer. If the Khmer box is left empty, the English text is shown.

The content is kept in your **Supabase** project. Until Supabase is connected the website shows its
built-in content and the editor runs in [demo mode](#demo-mode).

### How the website is published

The website is plain files on GitHub Pages. A **publish step** on GitHub Actions
([`.github/workflows/publish.yml`](.github/workflows/publish.yml)) turns the saved content into finished pages:
the English page `/`, the Khmer page `/km/`, the blog, `robots.txt` and `sitemap.xml`. Google, Bing and AI search
tools read those finished pages; they do not run the website's JavaScript, so without this step they would only
see the built-in English text.

The publish step runs:
- when someone **saves in the editor** (about 2 minutes later, once [automatic publishing](#step-6-automatic-publishing) is set up);
- when code is pushed to the `main` branch;
- **every morning at about 05:00** Phnom Penh time, which also publishes posts scheduled for that day;
- when an owner presses **Rebuild the website now** under Publishing.

If the publish step fails (for example Supabase does not answer, or a check finds a broken page), the website
that is already online stays as it is.

---

## One-time setup

Who does what: the **Supabase** steps (1–4 and 6) need someone signed in to the Supabase project, and steps 5
and 6 need someone who can change the GitHub repository's settings. Allow about 30 minutes in total.

### Step 1: Create the tables

1. In Supabase open **SQL Editor** → **New query**.
2. Open the file [`supabase/setup.sql`](supabase/setup.sql), copy all of it, paste it in and press **Run**.

It should finish with "Success". It adds five tables (`site_content`, `site_content_history`, `cms_staff`,
`blog_posts`, `blog_posts_history`) and one photo folder (`site-media`). It does not change anything else in
the project, and it is safe to run again. If the project already has a different table with one of those names,
it stops with a message and changes nothing: tell the developer.

### Step 2: Create your own login

1. Open **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter your email and a password, tick **Auto Confirm User**, and create it.

### Step 3: Make yourself the owner

In **SQL Editor**, run this with your own email in place of `YOUR_EMAIL`:

```sql
insert into public.cms_staff (user_id, email, role)
select id, lower(email), 'owner' from auth.users where lower(email) = lower('YOUR_EMAIL')
on conflict (user_id) do update set role = 'owner'
returning email, role;
```

The result should show one row with your email and `owner`. If it shows no rows, the email does not match
the user you created in step 2.

### Step 4: Connect the website

1. In Supabase press **Connect** at the top of the project (or open **Settings** → **API Keys**).
2. Copy the **Project URL** (looks like `https://abcdefgh.supabase.co`) and the **publishable key**
   (starts with `sb_publishable_`). If the project has no publishable key yet, create one under
   **Settings** → **API Keys**.
3. Open [`cms-config.js`](cms-config.js) and paste them between the quotes:

   ```js
   window.CMS_CONFIG = {
     url: 'https://abcdefgh.supabase.co',
     key: 'sb_publishable_...',
     // keep the other lines as they are
   };
   ```

4. Save (commit) the file.

> **Never put a secret key in this file.** The publishable key is designed to be public: everyone who
> opens the website can see it, and it can only do what the rules from step 1 allow (read the published
> content). A key that starts with `sb_secret_`, or the old `service_role` key, gives full access to the
> whole project and must never be pasted into the website or sent to anyone.

### Step 5: Let GitHub Actions publish the website

Do this once, right after the code with `.github/workflows/publish.yml` is on the `main` branch:

1. On GitHub open the repository → **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, choose **GitHub Actions**.
3. Check that **Custom domain** still shows `wingmaker-kh.com` (on the live repository) and that
   **Enforce HTTPS** is ticked.
4. Open the **Actions** tab → **Publish website** → **Run workflow** → **Run workflow**. After 1–2 minutes the
   run should have a green tick. Then open the website, `/km/`, `/blog/` and `/sitemap.xml`.

Until the source is switched, GitHub keeps serving the files exactly as they are in the repository, without the
Khmer page and the blog.

### Step 6: Automatic publishing

This makes a save in the editor start the publish step. Without it, changes still reach visitors at once
(the page loads the saved content), but Google and AI search see them only after the next morning's rebuild,
and new blog posts appear only then.

**a. Create a GitHub token** (it allows only one thing: starting this repository's workflows).

1. On GitHub: your picture (top right) → **Settings** → **Developer settings** → **Personal access tokens** →
   **Fine-grained tokens** → **Generate new token**.
2. **Token name:** `WingMaker publish`. **Expiration:** the longest offered (1 year). Put a reminder in your
   calendar two weeks before it ends.
3. **Resource owner:** the account that owns the repository. **Repository access:** **Only select repositories**
   → choose the website repository.
4. **Permissions** → **Repository permissions** → **Actions**: **Read and write**. Leave everything else as it is.
5. **Generate token** and copy it. GitHub shows it only once. Do not send it by chat or email.

**b. Run [`supabase/publish.sql`](supabase/publish.sql)** in the Supabase SQL Editor, the same way as step 1.

**c. Store two secrets in Supabase Vault.** Find **Vault** in the Supabase dashboard (type "Vault" in the search
at the top of the dashboard) and add two secrets with exactly these names:

| Name | Secret value |
| --- | --- |
| `github_publish_token` | the token from step a |
| `github_publish_repo` | the repository, for example `pwintsan4238/wingmakeracademy` |

If you cannot find the Vault screen, you can run this in the SQL Editor instead, then **delete that query** from
the editor's saved queries and history, because the SQL Editor keeps the text of what you ran:

```sql
select vault.create_secret('PASTE_THE_TOKEN', 'github_publish_token');
select vault.create_secret('pwintsan4238/wingmakeracademy', 'github_publish_repo');
```

**d. Test it.** In the editor open **Publishing**. It should say "On: every save asks GitHub (…) to publish". Press
**Rebuild the website now**: the list below shows "GitHub started the publish" within a few seconds, and the
**Actions** tab on GitHub shows a new run.

**Renewing the token** (once a year): generate a new token as in step a (or press **Regenerate token** on the
old one), then replace the value of `github_publish_token` in Vault. If you used SQL:

```sql
select vault.update_secret(id, 'PASTE_THE_NEW_TOKEN') from vault.secrets where name = 'github_publish_token';
```

If the token expires, saving still works and the morning rebuild still runs; only the 2-minute publish stops,
and **Publishing** shows "GitHub refused the token".

### Step 7: The first blog post

The Emirates open day post is ready in [`supabase/first-post.sql`](supabase/first-post.sql).

1. Run that file in the SQL Editor. It adds the post as a **draft** and does nothing if it is already there.
2. In the editor open **Blog**, open the post, read it through, and press **Publish**.

Until the website is connected to Supabase (step 4), the publish step shows the same post from
[`supabase/first-post.json`](supabase/first-post.json), so the page `/blog/emirates-cabin-crew-open-day-phnom-penh/`
exists from the first publish. Once it is connected, the website shows only posts published in the editor, so the
post is off the website from step 4 until you press **Publish** here. Do steps 4 to 7 in one sitting.

### Step 8: Sign in and turn off public sign-ups

1. Open your website address followed by `/admin/` and sign in with the email and password from step 2.
   Change something small, press **Save changes**, then press **View website**.
2. In Supabase open **Authentication** → **Sign In / Providers** (in some dashboards **Authentication** →
   **Settings**) and turn off **Allow new users to sign up**, unless another app in this project needs it.
   Nobody can change the website without being on the staff list anyway, but there is no reason to let strangers
   create users.

---

## Writing blog posts

**Blog** → **New post**. Fill in the title, summary and text in English; Khmer is optional. A post gets a Khmer
page at `/km/blog/…` once it has a Khmer title, summary and text.

- **Address:** made from the English title while the post is a draft. After publishing, leave it alone:
  changing it breaks links people have shared.
- **Text:** the buttons above the text add headings, bold, lists, links, notes, tables and photos.
  **Preview** shows how it will look. Every photo needs a short description of what it shows.
- **Publish date:** today publishes now. A later date schedules the post; it appears early in the morning of
  that day (the 05:00 rebuild). An earlier date is shown as the post's date.
- **Save draft** keeps it hidden. **Publish** puts it online in about 2 minutes; the editor shows "Live" with a
  link when the page is there. **Unpublish** takes it off the website. **Delete** removes it (a copy stays in
  `blog_posts_history`).
- New posts also appear in the "From the blog" strip on the home page, and in the nav and footer once there is
  at least one post.

**What makes a post useful and trusted** (from the research report):
- Answer the question in the first two sentences, then give the detail.
- Take airline facts only from the airline's own careers page. Link to it and write the date you checked it.
- Choose a trainer as the **Author**, so readers and Google see who checked the facts.
- Promise no jobs, and give no salary figure without an official source.
- End with the next step: the post's footer already shows the next intake date and the enrol button.
- Two to five **Frequently asked questions** with short, direct answers help Google and AI search quote the post.

---

## Search engines and AI search

The publish step already gives every page a title, description, canonical address, language links, structured
data (organisation, courses, next intake, trainers, blog posts, questions and answers) and a sitemap.
These one-time steps tell the search engines about it.

**For the owner of the domain (Google indexing):**
1. **Google Search Console** (search.google.com/search-console) → **Add property** → **Domain** →
   `wingmaker-kh.com`. Add the TXT record it shows at the company that manages the domain's DNS, then press **Verify**.
2. **Sitemaps** → enter `sitemap.xml` → **Submit**.
3. **URL inspection** → enter `https://wingmaker-kh.com/blog/emirates-cabin-crew-open-day-phnom-penh/` →
   **Request indexing**. Do the same for `https://wingmaker-kh.com/km/` and `https://wingmaker-kh.com/blog/`.

**Also worth doing:**
- **Bing Webmaster Tools** (bing.com/webmasters): sign in and choose **Import from Google Search Console**.
  Bing's index is also used by other search tools.
- **Google Business Profile:** make sure the name, address, phone number and opening hours match the
  **Search & sharing** and **Contact & social** screens, and that the website link is `https://wingmaker-kh.com/`.
- **Rich Results Test** (search.google.com/test/rich-results): paste the address of a post to see the
  structured data Google finds.

**AI crawlers (a choice for the owner):** `robots.txt` lets every crawler read the website, as before.
`OAI-SearchBot` is the crawler behind ChatGPT search and is named as allowed. `GPTBot` collects pages for training
OpenAI's models; it is allowed today. To block it, ask the developer to add a `GPTBot` block to the `robots()`
function in [`scripts/build.mjs`](scripts/build.mjs). Blocking it does not remove the site from ChatGPT search.

**Test copies:** a copy of the website published from any repository other than the live one
(`productionRepo` in `cms-config.js`) tells search engines not to index it, so it never competes with
wingmaker-kh.com.

---

## Adding and removing staff

1. In Supabase: **Authentication** → **Users** → **Add user**, enter their email and a password, tick
   **Auto Confirm User**.
2. In the editor: **Staff logins** → type the same email → choose **Editor** or **Owner** → **Add to staff list**.
3. Send them the `/admin/` address, their email and the password. They can change the password themselves
   after signing in (**Change password**, bottom left).

- **Editor** can change all website content and write blog posts. **Owner** can also add and remove staff and
  see the Publishing screen.
- **Remove** on the Staff logins screen stops someone editing straight away. Their Supabase user is not deleted.
- Having a Supabase user is not enough to edit: only people on the staff list can save changes.
- **Forgotten password:** in Supabase, delete that user under Authentication → Users, add them again with a
  new password, then add them again under Staff logins. (If it is your own owner login, repeat step 3 too.)

---

## Good to know

- **When do visitors see a change?** Straight away for new visitors, because the page loads the saved
  content. Someone who already has the website open sees it the next time they load the page. Google and AI
  search see it after the publish step (about 2 minutes). Blog posts are separate pages, so they appear only
  after the publish step.
- **Photos** are made smaller automatically before upload and stored in Supabase under **Storage** →
  `site-media`. Replacing a photo does not delete the old file; old files can be deleted there by hand.
- **Text formatting:** where a box says so (and under Other page text) you can use `<b>…</b>` for bold,
  `<em>…</em>` for italics and `<br>` for a new line. Any other code is removed or shown as plain text, for safety.
  Blog posts use the formatting buttons instead.
- **Free Supabase plan:** a project that is not used at all for about a week can be paused by Supabase. The
  morning rebuild reads from Supabase every day, which should keep it active. If it is paused anyway, the
  website keeps the pages from the last publish; press **Restore** in the Supabase dashboard.
- **GitHub's daily schedule** is switched off by GitHub after 60 days without any change to the repository.
  GitHub emails the repository owner before that. Re-enable it under **Actions** → **Publish website**.

### Undo a change

Every time a section is saved, the previous version is kept in the table `site_content_history`.

See the latest saved versions (SQL Editor):

```sql
select id, key, replaced_at, updated_by
from public.site_content_history
order by replaced_at desc
limit 20;
```

`key` is the section (`team`, `airlines`, `gallery`, `partners`, `contact`, `settings`, `programs`,
`schedule`, `seo`, `text`). `replaced_at` is when that version stopped being the live one. To put one back, use its
`id` in place of `123`:

```sql
update public.site_content c
set value = h.value
from public.site_content_history h
where h.id = 123 and c.key = h.key;
```

To throw away everything saved for one section and go back to the website's built-in content:

```sql
delete from public.site_content where key = 'team';
```

Blog posts keep their earlier versions (and deleted posts) in `blog_posts_history`:

```sql
select id, slug, change, replaced_at, updated_by
from public.blog_posts_history
order by replaced_at desc
limit 20;
```

### Demo mode

While `url` and `key` in `cms-config.js` are empty, `/admin/` opens without a login and shows a yellow
"Demo mode" note. Changes are kept only in that one browser, which is useful for trying the editor, and nobody
else sees them. Opening the website in the same browser shows a preview of most changes (blog posts appear only
in the editor).

---

## For whoever edits the code

- **The publish step:** `npm ci`, then `npm run build` writes the finished site into `_site/`, and `npm run check`
  checks it (one main heading per page, titles and descriptions, canonical and language links that point at each
  other, structured data, photos with descriptions, links and files that exist, the sitemap). A failed check stops
  the publish. Node 24 is needed (`engines` in `package.json`).
- **Test without Supabase:** `node scripts/build.mjs --fixture scripts/fixtures/sample.json --out /tmp/site`
  then `node scripts/check-build.mjs /tmp/site`. The fixture lists text that must (or, starting with `!`, must not)
  appear on each page.
- **`index.html` is the template.** The publish step fills it with the saved content for each language. Do not
  edit `_site/` (it is rebuilt every time and is not in git). `robots.txt` and `sitemap.xml` at the top of the
  repository are only used if the site is served without the publish step.
- **These parts are not edited in `index.html`:** class schedule, team, gallery, partners, the program text, the
  airline list, the intake date and times, the enrol form links, the contact and social links, and the search and
  sharing texts. Their built-in values live in [`content-defaults.js`](content-defaults.js). Once a section has been
  saved in the editor, the saved version wins.
- **All other text** is in `index.html` (English) and `i18n.js` (Khmer). If staff change one of those texts under
  **Other page text**, their version wins; **Reset** next to it in the editor goes back to the text in the files.
- Files: `cms-config.js` (connection and the live repository's name), `cms.js` (loads content and draws the sections,
  in the browser and in the publish step), `content-defaults.js` (built-in content), `admin/` (the editor),
  `blog.css` and `blog.js` (blog pages), `scripts/` (publish step and checks), `supabase/` (database setup).
- The editor loads the Supabase library and, for the blog preview, `marked` (same version as `package.json`,
  with an integrity hash) from the jsDelivr CDN. The public website loads neither.

## If something does not work

| What you see | What to do |
| --- | --- |
| "The CMS database is not set up yet" | Run `supabase/setup.sql` (step 1). |
| "Not on the staff list" after signing in | Do step 3 (first owner), or ask an owner to add you under Staff logins. |
| "Wrong email or password" | Check the user under Authentication → Users. See "Forgotten password" above. |
| "This account is not confirmed yet" | The user was created without **Auto Confirm User**: delete and add again with it ticked. |
| `/admin/` shows "Demo mode" on the live website | `cms-config.js` is still empty, or the change is not published yet. |
| Saved, but the website still shows the old content | Reload the page. If it stays old, check that the `url` and `key` in `cms-config.js` are from the same project you ran `setup.sql` in. |
| `/km/` or `/blog/` shows "Page not found" | Step 5: the Pages source is not **GitHub Actions** yet, or the last publish failed (see the next row). |
| A publish run on GitHub has a red cross | Open the run in the **Actions** tab: the "Build the pages with the saved content" or "Check the pages" step names the problem. The website keeps the last good version meanwhile. |
| Publishing says "GitHub refused the token" | The token expired or was deleted: make a new one (step 6a) and replace it in Vault. |
| Publishing says "GitHub refused the request" | The token is not for this repository or lacks Actions "Read and write", or `github_publish_repo` is misspelled. |
| A blog post is saved but not on the website | Check that it is **Published** and its date is not in the future, then look at the Publishing screen and the Actions tab. |
