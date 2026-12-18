# ActRefiner project page

[Visit the project page](https://actrefiner.github.io/)

Static website for **ActRefiner: Spatially Grounded Action Conditioning for Precise Action Following in World Models**.

## Edit and preview

- `index.html`: page content, authors, resource links and BibTeX.
- `styles.css`: typography, colors and responsive layout.
- `app.js`: interactive comparisons, video reels and citation copying.
- `assets/`: research figures and demonstration media.

Run `python3 -m http.server 4173` in this directory and open `http://localhost:4173`.

## Visitor statistics

`analytics.js` loads Google Analytics 4 only on `https://actrefiner.github.io` and only after a visitor chooses **Allow**. The **Privacy** button in the footer lets visitors change their choice. Local previews and forks do not contribute to the reports. Use the public web stream measurement ID in `index.html` (`data-measurement-id`). An empty ID disables the integration.

Use **Total users** for distinct measured visitors and **Views** for page views. The Events report groups clicks by destination. `code_click` and `paper_click` include repeated links to the same resource. `model_data_click` opens the resources section, while `model_click` and `dataset_click` open ModelScope. `bibtex_click` opens the citation and `copy_bibtex_click` counts presses of its copy button.

## Publication

GitHub Pages serves the root of the `main` branch. `.nojekyll` keeps the static assets unchanged. Push updates to `main` to publish them.

Keep the Google site-verification meta tag in `index.html` to retain Search Console verification. `robots.txt` lists `sitemap.xml` and the equivalent plain-text `sitemap.txt`, both containing only the canonical homepage. The text sitemap provides an alternative submission URL if Search Console cannot process the XML submission. Keep their URL lists in sync, and update the XML sitemap's `lastmod` when page content changes.

Code links to [MarkusJu233/ActRefiner](https://github.com/MarkusJu233/ActRefiner). Model & Data links to the [ActRefiner model](https://www.modelscope.ai/models/MarkusJu/ActRefiner) and [ActBench dataset](https://www.modelscope.ai/datasets/MarkusJu/ActBench) on ModelScope. Paper links to [arXiv:2612.13170](https://arxiv.org/abs/2612.13170), and the page includes its arXiv BibTeX citation. The page contains no direct document or archive downloads.
