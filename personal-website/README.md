# cadencarter.me

Personal portfolio site for Caden Carter. Plain HTML, CSS and JavaScript: no build step, no frameworks.

## Edit the content

**Almost everything you'll change is in `js/content.js`.** Open it in any editor, change the text, save, refresh.

- Any text that starts with `TODO` shows on the page with a **dashed orange outline**, and the browser
  console lists every one left. Search `content.js` for `TODO` before you publish.
- Wrap a word in backticks (`` `D+` ``) to show it in the code style.
- Lists show in the order written (most proficient / most important first).

| To change… | Edit |
|---|---|
| Name, tagline, intro, rotating "I build …" words | top of `content.js` |
| Bio, hobbies | `about` |
| Aerial Matrix + attachments | `featured` → `attachments` |
| More projects later | `more` (cards appear under the featured project) |
| Jobs | `experience` |
| Schools, GPA, honors, coursework | `education` |
| Skills | `skills` |
| Email, LinkedIn, GitHub | `contact` |
| Colors / fonts | top of `css/style.css` |

## Add pictures

- **Attachment photos:** put them in `assets/img/` (e.g. `assets/img/light-1.jpg`), then list them in that
  attachment's `images: [...]` in `content.js`. The first image is shown large, the others in a grid
  under it. Until then a "photo coming soon" frame is shown. Aim for JPGs about 1600 px wide or smaller.
- **Headshot / graduation photo:** replace `assets/img/headshot.{jpg,webp}` or `graduation.{jpg,webp}`
  (keep both file types, or change the paths in `content.js`).
- **Link preview image:** `assets/img/og-card.jpg` (1200×630) is what LinkedIn/iMessage show when the link is shared. Replace it any time.

## Update the resume

Replace `assets/resume/Caden_Carter_Resume.pdf` with the new PDF (same name). The **Download** and
**Open** buttons use it straight away. The small preview is a picture of page 1
(`assets/resume/resume-preview.jpg`); make a new one by taking a screenshot of page 1 and saving it over
that file, or with poppler installed:

```bash
pdftoppm -jpeg -r 80 -f 1 -l 1 -singlefile assets/resume/Caden_Carter_Resume.pdf assets/resume/resume-preview
```

Also change `resume.updated` in `content.js`.

## Preview locally

Double-clicking `index.html` works. To match the live site exactly (the resume check needs a server):

```bash
python3 -m http.server 8000
```

then open http://localhost:8000.

## Publish on GitHub Pages (cadencarter.me)

1. Create a repo named `cadencarter.github.io` and put the **contents** of this folder at its root
   (`index.html` at the top level, with `CNAME` beside it).
2. Repo **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main` / `(root)`.
3. The `CNAME` file already says `cadencarter.me`. Once GitHub issues the certificate, tick
   **Enforce HTTPS** on the same page.

## Analytics (free)

`index.html` has a GoatCounter line commented out in `<head>`. Sign up at goatcounter.com (free for
personal sites), then uncomment the line and put your code in place of `YOURCODE`. No cookies, so no
cookie banner needed.

## Files

```
index.html          page shell (header, section slots, footer)
404.html            "not found" page for GitHub Pages
CNAME               custom domain for GitHub Pages
css/style.css       all styles; Tokyo Night colors at the top
js/content.js       ALL the text: edit this
js/main.js          builds the page from content.js; theme toggle, tabs, etc.
assets/fonts/       JetBrains Mono + Inter (self-hosted, OFL licensed)
assets/img/         photos, favicon
assets/resume/      resume PDF goes here
```
