# Mohamed Elmi

My portfolio. Plain HTML, with nothing to install or build. To preview it, run `python3 -m http.server 8000` in this folder and open <http://localhost:8000>.

## Change something

Everything on the page is in `content.txt`. On GitHub, open it, click the pencil, edit and choose **Commit changes**. The site updates in a minute or two. A guide to every line is at the bottom of that file.

- **New photo:** upload it to the `files` folder (**Add file > Upload files**), then add `image: name.jpg | Caption` to the project.
- **Empty slot:** `image: blank | What goes here` holds a place for a photo. Replace `blank` with the file name when you have it, or delete the line to hide it.
- **New project:** copy a project block and change it. Add `featured: yes` to show it large.
- **Dots on a board photo:** `spot: 50 30 | Part name | What it does` puts a dot 50% across and 30% down the first photo.
- **"What I did" switch:** put `==two equals signs==` around the parts you did yourself.

File names must match exactly, including capitals. Use JPG, PNG, WebP or GIF for photos (not HEIC) and MP4 for video, up to 25 MB each.

`demos.js` holds the radio, the filter slider and the processor race. `drafts/blank-template.txt` is an empty version of `content.txt`.

## Put it live

In **Settings > Pages**, set the source to **Deploy from a branch**, branch `main`, folder `/ (root)`. The address is <https://moooooomo.github.io/Website/>.

## Older pages

`about.html`, `c2s2.html`, `coursework.html`, `personal.html` and everything in `projects/` and `assets/` are from the first version of the site. They still open by address, but the home page no longer links to them. Their text can be moved into `content.txt` one project at a time.
