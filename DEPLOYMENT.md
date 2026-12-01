# Publishing First Light

## Routine releases

For the connected portfolio, push a commit to `main` or merge a pull request. GitHub Actions builds the site, runs Chromium checks, uploads the checked artifact to S3, refreshes CloudFront and compares the live homepage, HTML résumé and PDF with the release files. Pull requests run validation. [Release workflow](./.github/workflows/deploy.yml) · [Publishing action](./.github/actions/publish-site/action.yml)

| From the repository checkout | Command |
| --- | --- |
| List recent releases and their run IDs | `gh run list --workflow deploy.yml --branch main --limit 5` |
| Follow a run and return its exit status | `gh run watch RUN_ID --exit-status` |
| Read the failed step’s log | `gh run view RUN_ID --log-failed` |
| Publish the current main commit again | `gh workflow run deploy.yml --ref main` |

Replace `RUN_ID` with the numeric ID from the first command. To roll back a content change, revert its commit and push the revert to `main`. An Actions run for an older commit checks the current branch head before it uploads.

## One-time setup for the site operator

Use the AWS account that owns the portfolio and a GitHub account with administrative access to its repository. The hosting scripts target `liamshermanparris.ca` and `liamshermanparris.com`. To host a separate copy elsewhere, build and serve `dist/` on your static host and set the canonical hostname for that copy. [Domain settings](./SEO-AUDIT.md)

| Platform | Prepare the publishing shell |
| --- | --- |
| Windows | From an administrator PowerShell, run `wsl --install -d Ubuntu`. Restart if prompted, open Ubuntu and put the checkout in your Linux home directory. Follow the Ubuntu row and sign in inside WSL. [Microsoft’s WSL guide](https://learn.microsoft.com/en-us/windows/wsl/install) |
| macOS | With Homebrew installed, run `brew install git gh`. Run the setup commands below in Terminal. |
| Debian / Ubuntu | Run `sudo apt-get update && sudo apt-get install -y git gh`. If your package is missing or too old for `gh variable set`, use the [official GitHub CLI packages](https://github.com/cli/cli/blob/trunk/docs/install_linux.md). |
| openSUSE Tumbleweed | Run `sudo zypper install git-core gh`. |
| Arch Linux | On an up-to-date system, run `sudo pacman -S --needed git github-cli`. |

From the folder containing `setup.sh`, sign in to GitHub if needed. Inspect the target first.

```sh
gh auth login --hostname github.com
bash setup.sh --inspect
```

Inspection may install missing workstation tools or prompt for AWS sign-in. It reads the live AWS configuration and prints the account, CloudFront distribution and S3 origin without changing hosting or GitHub. To choose a particular configured profile, use `AWS_PROFILE=my-profile bash setup.sh --inspect` and use the same prefix for setup. Linux setup can install the signed AWS CLI v2 on x86-64 or ARM64. macOS uses Homebrew for a missing CLI. [AWS CLI installation](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)

When the printed target matches the portfolio, bind it and publish.

```sh
bash setup.sh
```

The default mode adopts the manually launched site. On first adoption it compares either the homepage or PDF at the public URL with the S3 object. It records the distribution and bucket prefix in a separate publisher stack. Future releases check that binding and preserve unrelated files in an adopted origin. A fresh checkout can reuse the bound repository. Use `--repo OWNER/NAME` to choose a repository explicitly. Add `--public` to create it with public visibility.

## AWS access and fresh hosting

The publish job exchanges GitHub’s OIDC identity for temporary AWS credentials. Setup records the role and stack as Actions variables. It uses the `production` environment where available, with a branch-bound mode for private repositories on plans without environments. The selected repository and `main` are part of the trust policy. [Publisher template](./infra/cloudformation/live-publisher.yaml) · [GitHub’s AWS OIDC guide](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)

Use `bash setup.sh --new-site` only when provisioning fresh hosting for these domains or resuming that installation. This creates billable AWS resources in the selected account. If setup prints nameservers, configure the registrar delegation, wait for it to propagate, then repeat the command. Hosted zone IDs come from the installation or discovery in that account. [Hosting template](./infra/cloudformation/site.yaml)

```mermaid
flowchart TD
    live{"Is the site already live?"}
    live -->|Yes| adopt["Verify existing CloudFront and S3 origin"]
    live -->|No| zones["Find or create public DNS zones"]
    zones --> dns{"Are nameservers delegated?"}
    dns -->|No| registrar["Set registrar nameservers and resume setup"]
    registrar --> dns
    dns -->|Yes| provision["Provision hosting"]
    adopt --> release["Publish to the verified origin"]
    provision --> release
```

If Git reports “Repository not found,” check `git remote get-url origin`, `gh api user --jq .login` and `gh repo view OWNER/NAME` in the same shell. A local `.git` directory can coexist with an inaccessible remote. If the CLI can open the intended repository and plain Git over HTTPS still fails, run `gh auth setup-git --hostname github.com` and retry `git fetch origin main`. [GitHub CLI credential helper](https://cli.github.com/manual/gh_auth_setup-git)
