---
title: Your data
description: Export, import or clear your Cert Prep progress stored in this browser.
---

# Your data

Everything you do in Cert Prep is saved in this browser's `localStorage` under keys starting with `certprep:`. That includes quiz answers, chapter notes, highlights, chapters marked done and, later, flashcard schedules and drill stats. Nothing leaves your machine.

That also means clearing site data, using a private window or switching browsers starts you from zero. **Export a backup regularly.** If the last JSON backup is a week old or more, a reminder appears at the top of every Cert Prep page. The Markdown exports are for reading your notes elsewhere and do not count as a backup, because they leave out flashcard schedules, stats and checklists.

<div class="cp-backup"></div>

- **Export JSON backup** downloads one file with everything.
- **Import (merge)** adds a backup on top of what is already here. When both have the same entry, the backup's version wins.
- **Import (replace all)** wipes the current data first, then loads the backup.
- **Export notes as Markdown** downloads one `.md` file with every chapter's notes and highlights, with YAML frontmatter at the top.
- **Export for Obsidian (.zip)** downloads a `Cert Prep/` folder with one note per chapter plus an index note. Each note has frontmatter (`chapter`, `part`, `source`, `jit_days`, `status`, `tags` and so on), so you can query it with Dataview. Unzip it into your vault. Re-exporting overwrites the same file names, so keep your own additions in separate notes.
- **Clear all Cert Prep data** needs two clicks and only removes `certprep:` keys. The rest of the site is unaffected.
