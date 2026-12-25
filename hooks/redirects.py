"""Write redirect pages for addresses removed when Prep, Networking and AEC
were folded into Knowledgebase. GitHub Pages has no server-side redirects."""
from html import escape
from pathlib import Path
from urllib.parse import quote

HUB = "https://robertovallado.dev/"

REDIRECTS = {
    "aec/2026/01/05/terraform-azure-vm-iis-lab-dy67": "journal/2026/01/05/terraform-azure-vm-iis-lab-dy67/",
    "networking/2026/09/07/hp-z210-bios-update": "journal/2026/09/07/hp-z210-bios-update/",
    "prep/2026/01/20/gratitude": "journal/2026/01/20/gratitude/",
    "prep/2026/06/19/access-control": "journal/2026/06/19/access-control/",
    "aec/category/aec": "journal/category/aec/",
    "networking/category/homelab": "journal/category/homelab/",
    "prep/category/hacking": "journal/category/hacking/",
    "prep/category/éditorial": "journal/category/éditorial/",
    "journal/category/technical-interview-topics": "journal/category/technical-reference/",
}
for section in ("aec", "networking", "prep"):
    REDIRECTS[section] = "journal/"
    REDIRECTS[f"{section}/tags"] = "journal/tags/"
    REDIRECTS[f"{section}/archive/2026"] = "journal/archive/2026/"
    REDIRECTS[f"{section}/author/robertovallado"] = HUB

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Page moved</title>
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url={url}">
</head>
<body><p>This page moved to <a href="{url}">{url}</a>.</p></body>
</html>
"""


def on_post_build(config, **kwargs):
    site = Path(config.site_dir)
    for old, new in REDIRECTS.items():
        page = site / old / "index.html"
        if page.exists():
            raise SystemExit(f"redirects: {old} is a real page, remove it from REDIRECTS")
        if not new.startswith("http"):
            if not (site / new / "index.html").exists():
                raise SystemExit(f"redirects: target {new} does not exist")
            new = config.site_url + quote(new)
        page.parent.mkdir(parents=True, exist_ok=True)
        page.write_text(PAGE.format(url=escape(new)), encoding="utf-8")
