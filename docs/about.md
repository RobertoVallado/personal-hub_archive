---
hide:
  - toc
---

# About

Notes on application security, .NET and clean code.

I write about vulnerabilities, how they are exploited, and how to build software that prevents them.

It is also my working reference for concepts and procedures I use.

> For anyone who values **Clean Code**, **Good Development Practices** and **Application Security**.

---

## Simple is Always __"Bueno"__!

```mermaid
%%{init: {'theme': 'base', 'htmlLabels': false, 'themeVariables': {'primaryTextColor': '#1a1a1a', 'textColor': '#1a1a1a', 'lineColor': '#546e7a'}}}%%
graph TD
    %% Root
    Root[📦 Project Root]

    %% Main folders
    Root --> Docs[📚 docs/]
    Root --> Config[⚙️ Configuration]

    %% Docs structure
    Docs --> Archive[🗂️ archive/]
    Docs --> SharedDocs[📄 shared/]

    %% Archive contents
    Archive --> ArchAuthor[✍️ author/]
    Archive --> ArchImages[🖼️ images/]
    Archive --> ArchPosts[📝 posts/]

    %% Shared docs
    SharedDocs --> Stylesheets[🎨 stylesheets/]
    SharedDocs --> About[ℹ️ about.md]

    %% Configuration files
    Config --> Docker[🐳 docker-compose.yml]
    Config --> Dockerfile[🐳 Dockerfile]
    Config --> MainConfig[📘 mkdocs.yml]

    %% Styling
    style Root fill:#263238,stroke:#000,color:#ffffff,font-weight:700,stroke-width:2px

    style Docs fill:#90caf9,stroke:#1e88e5,color:#000000,font-weight:700,stroke-width:2px
    style Archive fill:#64b5f6,stroke:#1565c0,color:#000000,font-weight:700,stroke-width:2px
    style SharedDocs fill:#81d4fa,stroke:#0288d1,color:#000000,font-weight:700,stroke-width:2px

    style Config fill:#ce93d8,stroke:#7b1fa2,color:#000000,font-weight:700,stroke-width:2px

    %% File-level styling
    classDef file fill:#90a4ae,stroke:#546e7a,color:#000000,font-weight:700,stroke-width:1px
    class About,Docker,Dockerfile,MainConfig,ArchAuthor,ArchImages,ArchPosts,Stylesheets file

```

Beyond the initial template, this site has been extended with additional libraries and tools that I selectively integrate as needed. Each addition is chosen to improve structure, organization, and functionality, while staying aligned with long-term maintainability. I avoid unnecessary dependencies and prefer fully understanding what I use, so every library and organizational decision serves a clear purpose rather than convenience alone.

## Deployment with GitHub Actions

This site is automatically deployed using GitHub Actions. Every time changes are pushed to the main branch, a workflow is triggered to build the MkDocs site and publish the generated static files.
I try to keep it always up to date, removes the need for manual deployment, and keeps the publishing process consistent, repeatable and easy for me.

```mermaid
%%{init: {'theme': 'base', 'htmlLabels': false, 'themeVariables': {'primaryTextColor': '#1a1a1a', 'textColor': '#1a1a1a', 'lineColor': '#546e7a'}}}%%
graph LR
    Dev[👨‍💻 Local Changes] --> GitHub[📦 GitHub Repository]
    GitHub --> Action[⚙️ GitHub Actions Workflow]
    Action --> Build[🏗️ Build MkDocs Site]
    Build --> Deploy[🚀 Deploy Static Site]
    Deploy --> Live[🌐 Live Documentation]

    %% Styling
    style Dev fill:#90caf9,stroke:#1e88e5,color:#000000,font-weight:700
    style GitHub fill:#a5d6a7,stroke:#2e7d32,color:#000000,font-weight:700
    style Action fill:#ffa726,stroke:#ef6c00,color:#000000,font-weight:700
    style Build fill:#b39ddb,stroke:#5e35b1,color:#000000,font-weight:700
    style Deploy fill:#f48fb1,stroke:#ad1457,color:#000000,font-weight:700
    style Live fill:#263238,stroke:#000,color:#ffffff,font-weight:700
```

#