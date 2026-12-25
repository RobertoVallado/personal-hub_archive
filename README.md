# Development & Security: knowledge base and blog

Source of **[archive.robertovallado.dev](https://archive.robertovallado.dev/)**, my technical blog and knowledge base: notes on cybersecurity, networking, clean code practices and certification prep.

Built with **MkDocs + Material for MkDocs**. The structure started from the official Material for MkDocs blog tutorials and has been adapted to my own workflow and deployment.

## Contents

- **Knowledgebase:** posts with tags, categories, authors and an RSS feed (technical reference, homelab, security, AEC notes)
- **Archive:** older vault posts
- **Cert Prep:** a structured study track (infrastructure and connectivity, IPv4/IPv6 addressing, subnetting, switching, IOS CLI and more), with a plan and progress dashboard
- **Lexicon:** glossary of terms

## Stack

| Piece | Use |
|---|---|
| MkDocs + Material | Site generator and theme |
| Plugins | blog, tags, search, rss, macros, meta |
| `hooks/`, `ext/` | Python hooks (social media cards, slug generation) |
| `overrides/` | Custom home page and template partials |
| `extra_javascript` + macros | Custom scripts and build-time environment variables |

## Run locally (Docker)

```bash
docker compose up --build    # http://localhost:4203, live reload on file changes
```

The container (Python 3.11) installs MkDocs, Material and the plugins, then runs `mkdocs serve` with live reload, so the environment is the same on every machine.

## Deploy

Every push to `main` runs the GitHub Actions workflow in `.github/workflows/ci.yml`: it builds the site with `mkdocs build --strict` and publishes it to GitHub Pages.

## License

Modifications © 2025 Roberto Vallado.
Original software © 2016–2023 Martin Donath, Alex Voss, licensed under the MIT License (see `LICENSE`).
