# The demo on the project's site

The browser demo lives at <https://www.joshua-d-miller.com/projects/family-chalk-planner/demo/>. It's plain
files: no server behind it. Each release of the board attaches them as **`demo.zip`**, built by
`npm run build:demo` in the Release workflow. The site's own repository publishes them. This page is for
whoever looks after the site: Josh, or a session working in that repository.

## The step in the site's workflow

Add this to the site's GitHub Pages workflow, after the site is built and before the Pages upload
(`actions/upload-pages-artifact`). `_site` stands for the built site's folder: use the one the workflow
uploads.

```yaml
      - name: The Family Chalk Planner demo (the newest release's demo.zip)
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh release download --repo joshua-d-miller/family-chalk-planner --pattern demo.zip --dir "$RUNNER_TEMP"
          mkdir -p _site/projects/family-chalk-planner/demo
          unzip -q -o "$RUNNER_TEMP/demo.zip" -d _site/projects/family-chalk-planner/demo
```

- The board's repository is public, so the workflow's own token is enough to download.
- `gh release download` with no tag takes the newest release, so the site shows the newest board after its
  next build. The site builds every night, and the Release workflow starts its build as soon as a release
  is published if the board's repository has the secret `SITE_REPO_TOKEN`: a fine-grained token for the
  site's repository only, with **Actions: Read and write**. Without it, run the site's workflow by hand
  (Actions → its workflow → Run workflow) or wait for the nightly build.
- The demo's files sit at the top of `demo.zip` (`index.html`, `worker.js`, `edit/`, `admin/`...), so
  they unpack straight into the `demo/` folder.
- The project page beside it (`/projects/family-chalk-planner/`) is where the demo's **Install your own**
  link goes.

## Checking it

After the site's workflow finishes:

1. Open the demo address. The board shows with the sample family and a bar at the bottom: *Demo · nothing is
   kept*.
2. Tap **🔑 Admin console** in the bar, then **🖼️ Wall**. Both open, already signed in and paired.
3. Reload. Anything you changed is gone and the sample family is back.

If the bar says the browser can't run the demo, or a page is blank, open the browser's console. A 404 for
`worker.js` or `sqlite3.wasm` means the files went to the wrong folder.

The demo needs its files served from the same address as the pages, under `/projects/family-chalk-planner/demo/`.
GitHub Pages does that already. A folder without its `/` on the end is redirected to one with it, and the demo
relies on that.
