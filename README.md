# Sai Vishal Dharisa · Portfolio

My personal portfolio, designed like a graph-paper lab notebook. It has project cards you can try out (a token stream, a tokenizer, a trade circle and a tiny terminal), a desk you can drag things around on, a lab log, and a sticky note that writes me an email.

**Live:** https://myportfolio-mocha-eta.vercel.app

## Animations
The page has a notebook-style animation layer in `anim.js` and the end of `styles.css`: the headline writes itself in, the stamp thuds down, the sketch draws itself, pages and sticky notes drop onto the desk as you scroll, the lab-log line draws down, a pencil tracks scroll progress, and the contact note folds into a paper plane. It is all plain CSS/JS and switches off for visitors who prefer reduced motion.

## Stack
Plain HTML, CSS and JavaScript. No framework and no build step. Fonts come from Google Fonts. Every push to `main` is deployed by Vercel as a static site.

## Run locally
```bash
git clone https://github.com/saivishaldharisa-web/my_portfolio.git
cd my_portfolio
python3 -m http.server 8000   # then open http://localhost:8000
```
You can also open `index.html` directly in a browser.
