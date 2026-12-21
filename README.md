# LAV Flight Simulator website

The download site for LAV Flight Simulator 1.0.0: plain HTML and CSS, no build step, no
third-party calls (the fonts are served from `fonts/`). It follows design direction A,
"Dusk hangar", from the design canvas.

| Page | What it is |
| --- | --- |
| `index.html` | Home: hero and Download button, stats, features, hangar, system requirements, FAQ |
| `aircraft.html` | All 21 aircraft, grouped, with the four clickable cockpits and two cockpit views marked |
| `news.html` | What's new: news posts, newest first (see "Posting news" below) |
| `bugs.html` | Bug report form, "make the zip" steps, known issues |
| `credits.html` | Model, software and font credits, generated from the game's `CREDITS.md` |
| `thanks.html` | Where the bug form lands after sending |
| `404.html` | Shown by GitHub Pages for any missing address |

Also here: `css/site.css`, `js/site.js` (the fun layer: scroll reveals, counting stats, the
pinned bar, back-to-top, the copy-hash button, the picture viewer, the aircraft filters and
the 404 fly-by; every page works without it, and it all stands still for visitors who turn on
"reduce motion"), `js/bugs.js` (the form works without it), `img/`, `fonts/`
(with their OFL licences), `lfs-system-requirements.pdf`, the favicons, `og-image.jpg`
(the 1200 × 630 share picture) and `tools/build_pages.py`.

`_originals/` holds the full-size source pictures. It is in `.gitignore`, so it stays on
this PC and is not published.

## Addresses

The site lives at https://lavflightsimulator-netizen.github.io/lav-fs-site/ (repository
`lavflightsimulator-netizen/lav-fs-site`). These are already filled in; each is marked with a
comment, so search for it if the address ever changes:

1. **Download link**, in `index.html` only (look for `DOWNLOAD URL`). Every other Download
   button on the site points at it. Now:
   `https://github.com/lavflightsimulator-netizen/lav-fs-site/releases/download/v1.0.0/LFS-1.0.0-Test-Build.zip`
2. **Site address** in the share (`og:`/`twitter:`) tags of every page, and `SITE_URL` near
   the top of `tools/build_pages.py`. If you move to your own domain, replace
   `https://lavflightsimulator-netizen.github.io/lav-fs-site/` everywhere. In PowerShell, from
   inside the site folder:

   ```powershell
   Get-ChildItem *.html | ForEach-Object { $t = [IO.File]::ReadAllText($_.FullName) -replace 'https://lavflightsimulator-netizen.github.io/lav-fs-site/', 'https://YOUR-ADDRESS/'; [IO.File]::WriteAllText($_.FullName, $t) }
   ```

3. **404 base**, in `404.html` (look for `404 BASE`): `/lav-fs-site/` now.
   Change it to `/` if the site moves to the root of an address (a custom domain).

**Still to do: the bug form address**, in `bugs.html` (look for `FORM ENDPOINT`). The
form's `action` is a placeholder until the form service is set up (see "The bug form"
below). Until then the Send button tells reporters that bug reports aren't switched on yet.
`_next` already points at the live `thanks.html`.

## Hosting on GitHub Pages

The site goes in its own **public** repository that holds only this folder. The game zip
goes on that repository's **Releases** page, because GitHub refuses files over 100 MB in a
repository and the zip is 249.6 MB (a release file can be up to 2 GB).

### 1. Create the repository

On github.com: **+** → **New repository**.

- Name: `YOUR-NAME.github.io` puts the site at `https://YOUR-NAME.github.io/`.
  Any other name, such as `lfs-site`, puts it at `https://YOUR-NAME.github.io/lfs-site/`.
- Public. No README, no .gitignore, no licence (this folder has its own).

### 2. Push this folder

This folder sits inside the game's repository, where it is untracked. The simplest way is to
make it a repository of its own (and, if you like, add `site/` to the game repo's `.gitignore`
so the two never mix):

```powershell
cd C:\Users\ADMIN\Desktop\LfsNative\site
```

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "LAV Flight Simulator website"
```

```powershell
git remote add origin https://github.com/lavflightsimulator-netizen/lav-fs-site.git
```

```powershell
git push -u origin main
```

### 3. Turn on Pages

In the new repository: **Settings** → **Pages** → **Build and deployment** →
Source **Deploy from a branch** → Branch **main**, folder **/ (root)** → **Save**.
After a minute or two the page shows the site's address. The empty `.nojekyll` file tells
Pages to serve the files exactly as they are.

### 4. Upload the zip as a release

In the repository: **Releases** → **Draft a new release**.

- **Choose a tag** → type `v1.0.0` → **Create new tag**.
- Title: `LAV Flight Simulator 1.0.0`.
- Drag `C:\Users\ADMIN\Desktop\LFS-1.0.0-Test-Build.zip` into the attachments box and wait
  for the upload to finish.
- Publish the release.

The download link is then:

```
https://github.com/lavflightsimulator-netizen/lav-fs-site/releases/download/v1.0.0/LFS-1.0.0-Test-Build.zip
```

Right-click the zip on the release page → Copy link address to be sure; it must match
the link in `index.html`.

The site shows the zip's SHA-256. If the zip is ever rebuilt, update the hash in `index.html`:

```powershell
Get-FileHash C:\Users\ADMIN\Desktop\LFS-1.0.0-Test-Build.zip
```

### 5. Paste the addresses and push again

After changing an address, push again:

```powershell
git commit -am "Live addresses"
```

```powershell
git push
```

### 6. Optional: your own domain

Buy a domain from any registrar, then in the repository **Settings** → **Pages** →
**Custom domain**, enter it (for example `lfs.example.com`) and save; GitHub adds a `CNAME`
file to the repository (pull it before your next push). At the registrar, add the DNS
records GitHub's Pages docs list: a `CNAME` record pointing a subdomain at
`YOUR-NAME.github.io`, or four `A` records for the bare domain. Tick **Enforce HTTPS** once
it is offered. Then put the domain in the site address (2) and set the 404 base (3) to `/`.

## The bug form

A static site cannot receive files, so the form posts to a free form service. Reporters
need no account.

**Tally cannot be wired to this form directly.** Tally forms live on tally.so; there is no
address a form on another site can post to, and its API only reads submissions. So there
are two ways to go. The page is wired for the first.

### Option A (wired in): FormSubmit, keeps the site's own form

[FormSubmit](https://formsubmit.co) takes a normal HTML form post with a file attached,
emails it to you and keeps nothing. No account for you or the reporter. Uploads are limited
to 10 MB per report, which the page already checks and tells the reporter about. (Check
the current limit on formsubmit.co before launch; your own mailbox's attachment limit
applies too.)

1. In `bugs.html`, set the form's `action` to `https://formsubmit.co/` followed by the email
   address the reports should go to.
2. Publish the site, open the bug page and send yourself a test report.
3. FormSubmit emails you an activation link. Click it. The test report then arrives.
4. The activation email also gives a random string. Put
   `https://formsubmit.co/THAT-STRING` in the `action` instead of your address, so your
   address is not in the page's source. Push again.
5. Set `_next` (the hidden field below the action) to the live `thanks.html` address.

FormSubmit shows a "not a robot" check before sending; that is its spam filter, and the
hidden `_honey` field catches simple bots too. Each report arrives as a table with the
kind of problem, summary, aircraft, where, how often, details, nickname, email and the
attached zip. If the reporter gave an email, reply to the message to ask them a question.

### Option C: our own relay (Google Apps Script, free, attachments)

`tools/bug_relay.gs` emails each report, with its zip or screenshot, to the Google account
that owns the script. No card, no domain.

1. Signed in as the receiving Google account, open script.google.com, New project, paste in
   `tools/bug_relay.gs`, save.
2. Deploy, New deployment, type Web app. Execute as: Me. Who has access: Anyone. Deploy and
   allow the permissions (it sends mail as you).
3. Copy the Web app URL (`https://script.google.com/macros/s/.../exec`).
4. In `bugs.html`, add `data-relay="THAT-URL"` to the `<form>` tag. Push.

Limits: 10 MB per file (checked by the page and the script), 60 reports a day, and
Google's own mail quota. After changing the script, Deploy, Manage deployments, edit, New
version; the URL stays the same.

### Option B: Tally, on its own page

Tally's free plan takes file uploads up to 10 MB each and has no monthly report limit.

1. Make a free account at [tally.so](https://tally.so) and create a form, **LFS bug report**.
2. Add these blocks (the same fields as the site's form):
   - **Multiple choice**, "What kind of problem?": The game crashed or froze / Something
     doesn't work / It looks wrong / It flies wrong / It runs slowly. Required.
   - **Short answer**, "One line about it". Required.
   - **Dropdown**, "Aircraft": Not about one aircraft, then the 21 aircraft as listed in
     `bugs.html`.
   - **Dropdown**, "Where in the game": Free flight / Flight school / Campaign / Challenge /
     Dogfight / Menus or settings / Starting the game.
   - **Dropdown**, "How often": Every time / Sometimes / Once.
   - **Long answer**, "What happened, and what did you expect?" Required. Help text: "The
     keys you pressed just before it helps most."
   - **File upload**, "Your bug-report zip". In its settings allow `.zip`, `.png` and `.jpg`.
     Help text: "Run Make a bug report in the game folder; the zip appears on your Desktop."
   - **Short answer**, "Nickname" (optional) and **Email**, "Email" (optional, help text
     "Only used to ask you a follow-up question").
3. Settings: turn on email notifications to yourself; set the redirect after submission to
   the live `thanks.html` address. Choose the dark theme so it sits well beside the site.
4. **Publish**, then **Share**. Copy the link (`https://tally.so/r/XXXXXX`).
5. In `bugs.html`, replace the whole `<form class="bug-form" …> … </form>` block with a
   panel that sends people there:

   ```html
   <section class="bug-form" aria-labelledby="send-h">
     <h2 id="send-h" style="font-size:22px">Send the report</h2>
     <p>The form opens on tally.so. Attach the zip there.</p>
     <p><a class="btn" href="https://tally.so/r/XXXXXX">Open the bug report form</a></p>
   </section>
   ```

   and delete the `<script src="js/bugs.js" defer></script>` line. Tally's embed snippet
   (Share → Embed) also works in place of the form, but it loads scripts from tally.so.

## Posting news

News lives in `news.html` only; nothing else needs editing.

1. Open `news.html`. Near the top is a commented-out template post (between the
   `POSTING NEWS` lines). Copy the `<article> … </article>` part of it.
2. Paste it just above the newest post, so the newest stays first.
3. Change the `id` (date plus a short name, e.g. `2027-03-01-release`; the date link uses it
   too), the date (`datetime="2027-03-01"` and the text `1 March 2027`), the tag
   (`Update`, `Test build`, `Fixes`, `Announcement`), the title and the paragraphs.
4. Push. The home page's news strip picks up the newest post's title and date by itself
   (`js/site.js` reads it from `news.html`).

Each post can be linked to directly: `news.html#2027-03-01-release`. Keep pictures to the
`img/` sizes below. Never put dates that aren't announced yet into a post.

## Changing the content

- **Credits and the aircraft page** are generated. After `CREDITS.md` changes, or to change
  an aircraft's line, edit `tools/build_pages.py` if needed and run, from the game repo:

  ```powershell
  python site/tools/build_pages.py CREDITS.md
  ```

  Every CC BY model keeps its author, its Sketchfab link and the licence link; that is what
  the licence asks for.
- **Facts on the pages** (21 aircraft, 25 lessons, 2 × 10 missions, 28 challenges, 74
  achievements, 4 v 4, the HD 4600 frame rates) are written into `index.html`; change them
  there.
- **Pictures**: the full-size sources are in `_originals/` and in the game repo
  (`shots/cinematic/`, `assets/aircraft/<id>/logo.png`). The site uses WebP at 480, 800 and
  1200 px wide (1600 for the hero). Keep new ones under about 100 KB.

## Trying it on this PC

From the game repo:

```powershell
python -m http.server 8767 --bind 127.0.0.1 -d site
```

then open http://127.0.0.1:8767/.

The pages were checked at 1440 and 375 px wide: no console errors, no broken links or
pictures, every text colour at 4.5:1 contrast or better, and every control reachable with
Tab and visibly focused.
