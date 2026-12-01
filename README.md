# First Light

Liam Sherman Parris’s portfolio and résumé. The site pairs a printable work history with case studies about the decisions behind the work. The interface borrows its windows and taskbar from early desktop software.

[Visit the portfolio](https://liamshermanparris.ca/) · [Read the résumé](https://liamshermanparris.ca/resume/) · [Download the PDF](https://liamshermanparris.ca/resume.pdf)

## Selected work

| Case study | Liam’s contribution |
| --- | --- |
| [WooCommerce catalog migration](https://liamshermanparris.ca/work/woocommerce-catalog-migration/) | Wrote a rate-limited PHP importer for thousands of live catalog entries and a Python tool to check the migrated text and images. |
| [OpenWater systems onboarding](https://liamshermanparris.ca/work/openwater-integrations/) | Gathered clients’ sign-in and data requirements, wrote tickets for the C# developer and implemented one integration from the company starter project. |
| [Dealership launch recovery](https://liamshermanparris.ca/work/dealership-launch-recovery/) | Reproduced a retired site on an affected workstation, traced it to a stale service worker and wrote the removal script. The client confirmed recovery on all known affected machines. |

[Browse all work on the portfolio](https://liamshermanparris.ca/#work) · [Read the case study sources](./src/content/projects)

## Run locally

Open a checkout or the extracted ZIP in the folder containing `package.json`. Use Node **22.x, version 22.12 or newer**, to match CI. Install the locked dependencies and start Astro.

```sh
npm ci
npm run dev
```

Open the address Astro prints, usually [localhost:4321](http://localhost:4321). In PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`. To check the production output locally, stop the dev server, run `npm run build`, then `npm run preview`. The generated site is in `dist/`.

<details>
<summary>First-time setup for Windows, macOS, Debian, Ubuntu, openSUSE or Arch</summary>

| Platform | Workstation setup |
| --- | --- |
| Windows | Install the Node 22 `.msi` for your processor and reopen PowerShell. For Git, run `winget install --id Git.Git -e --source winget`. [Node 22 installers](https://nodejs.org/download/release/latest-v22.x/) · [Git for Windows](https://git-scm.com/install/windows) |
| macOS | With Homebrew, run `brew install git node@22`, then `export PATH="$(brew --prefix node@22)/bin:$PATH"` in your shell. Add the export to your shell profile to keep it. The Node 22 `.pkg` is an alternative to Homebrew. [Homebrew](https://brew.sh/) · [Node 22 installers](https://nodejs.org/download/release/latest-v22.x/) |
| Debian / Ubuntu | Run `sudo apt-get update && sudo apt-get install -y git curl ca-certificates`, then use the nvm instructions below. |
| openSUSE Tumbleweed | Run `sudo zypper install git-core curl ca-certificates`, then use the same nvm instructions. |
| Arch Linux | On an up-to-date system, run `sudo pacman -S --needed git nodejs-lts-jod npm`. If another project uses a different system Node, use nvm for this checkout. [Arch Node 22 package](https://archlinux.org/packages/extra/x86_64/nodejs-lts-jod/) |

Open the extracted folder containing `package.json`, or clone the repository and enter it.

```sh
git clone https://github.com/LiamJSP/first-light-resume.git
cd first-light-resume
```

**For the nvm route**, install nvm once with the first command. Open a new Bash session in the project folder and run the second command to use the project’s Node version. [nvm installation](https://github.com/nvm-sh/nvm#installing-and-updating)

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.7/install.sh | bash
nvm install
```

</details>

## Technologies

| Technology | Job in this site |
| --- | --- |
| Astro, Markdown, TypeScript | Generate the résumé, case studies, blog, RSS feed and search index at build time. Visitors can open individual pages directly. |
| Svelte and CSS | Add role and technology filters to the work browser on Home, and topic and date controls to the writing index. CSS and local SVGs draw the desktop and landscape. |
| Playwright and GitHub Actions | Check the built site in Chromium and pass the checked files to the release job. |
| S3, CloudFront and CloudFormation | Store and serve static files. CloudFormation manages the publishing role and can also provision hosting for a new installation. |

## From change to visitor

```mermaid
flowchart TD
    pr["Pull request"] --> checks["Build and Chromium checks"]
    main["Push to main"] --> checks
    checks -->|Passing main build| artifact["Checked site files"]
    artifact --> publish["Publish with temporary AWS credentials"]
    publish -->|Upload| origin["S3 origin"]
    publish -->|Refresh cache| edge["CloudFront"]
    visitor["Visitor"] -->|HTTPS| edge
    edge -->|Cache miss| origin
```

For an installation already connected to AWS, a push to `main` starts the release. One-time setup on Linux, macOS or Windows with WSL is in the [deployment guide](./DEPLOYMENT.md).

## Code map

| Where | What to look for |
| --- | --- |
| [src/data/site.ts](./src/data/site.ts) | Contact details, work history and skills shared by Home and the HTML résumé |
| [src/content](./src/content) · [content schema](./src/content.config.ts) | One Markdown file per case study or blog post, with its required fields |
| [src/pages](./src/pages) · [src/layouts](./src/layouts) | Routes, article templates, RSS, search JSON and shared page metadata |
| [src/components](./src/components) · [src/styles](./src/styles) · [src/scripts](./src/scripts) | Desktop windows, project explorer, motion preferences and scroll effects |
| [public](./public) | Downloadable résumé, credited comic, icons and landscape artwork |
| [tests](./tests) · [scripts](./scripts) | Browser interactions, content checks and production output checks |
| [.github/workflows](./.github/workflows) · [infra](./infra) | Validation, publishing, workstation setup and AWS templates |

[Edit content or publish a blog post](./CONTENT.md) · [Run the project checks](./VERIFICATION.md)
