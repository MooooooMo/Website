# Mohamed Elmi Portfolio

A static portfolio built from Mohamed's Cornell Digication pages. It includes eight project pages, original hardware imagery, project reports, and links to the original Digication pages for the résumé, Bird-Tag report, and OptiSleep report.

## Preview locally

From this directory, run `python3 -m http.server 8000` and open <http://localhost:8000>. The site also works by opening `index.html` after extracting the archive.

## Publish on GitHub Pages

In **Settings → Pages**, choose **Deploy from a branch**, choose **main** and **/(root)**, then save. The URL appears in **Settings → Pages** once publishing finishes.

The site has no build step. Navigation and asset links are relative, so it works at a user homepage or under a project repository path.

## Edit the portfolio

Edit the bio and Digication résumé link in `about.html`. Project summaries appear on the homepage and their category page, and the longer writeups are in `projects/`. Shared styles and source media live in `assets/`.

## Sources

- [Original Cornell Digication portfolio](https://cornell.digication.com/mohamed-elmi/about-me)
- [Portfolio layout reference](https://wali-afridi.github.io/)
- [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
