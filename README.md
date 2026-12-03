# wrightcitysports.org (retired)

Retired on 2026-12-03. The site's youth sports links (Sports Closet, Coach's Playbook) and the Player 1 sponsor line moved to
[wrightcityathletics.org](https://wrightcityathletics.org) ([repo](https://github.com/jonmaestas/wright-city-athletics)).

- **Web:** `wrightcitysports.org`, `www.wrightcitysports.org`, and `(www.)wrightcitysports.com` 301 to
  `https://wrightcityathletics.org/`. Cloudflare Page Rules do this at the edge; the proxied DNS records point at the
  placeholder `192.0.2.1`, so no origin is involved. GitHub Pages is turned off for this repo.
- **Still live on the domain:** email to any `@wrightcitysports.org` address (Cloudflare Email Routing), plus the
  `coach.`, `gopitch.`, and `pitch-tracker.` subdomains. The redirect rules match only the bare domain and `www`.
- **Keep renewing the domain** so the old links keep redirecting and nobody else can claim them.
