# Publish First Light to AWS

The résumé site is already live at `liamshermanparris.ca`. From the extracted project folder on openSUSE, sign in to GitHub CLI as the repository owner or administrator and run this command.

```bash
bash setup.sh
```

Setup uses your current AWS session or prompts for sign-in. Select the AWS account that hosts the site. To use the profile from the original workstation deployment, run `AWS_PROFILE=saas-admin bash setup.sh`. Missing workstation tools are installed as needed. Node, npm and the browser suite run on GitHub’s runner.

## Connect the existing site

1. Before creating a repository, changing GitHub settings or provisioning AWS resources, setup finds the enabled CloudFront distribution with the exact canonical hostname. It checks that the public home page answers over HTTPS through CloudFront, follows the distribution’s default behavior to its S3 origin, and verifies the bucket owner. The terminal prints the AWS account, distribution ID and S3 path.
2. On the first connection, setup compares the public home page or résumé PDF with the corresponding S3 object. If neither matches, setup stops. An existing connection must match its saved distribution, bucket and origin path. This works for a launch from the original `npm run deploy`, a stack with another name, or a compatible site assembled in the console.
3. Setup creates or reuses the GitHub repository and enables Actions. A new repository defaults to private `first-light-resume` under the signed-in account. It also recognizes a checkout’s existing origin or a repository already bound to the site. Importing a ZIP that would replace tracked files asks for confirmation.
4. Setup creates or updates the separate `first-light-live-publisher` identity stack in `us-east-1`. It reuses the account’s GitHub OIDC provider or creates one. Its role can inspect the saved target, write release files under the selected S3 path and invalidate that distribution. The site’s infrastructure stays under its existing ownership.
5. Setup pushes `main` and follows the release. Each production job rechecks the distribution, S3 owner and saved origin before uploading. It uploads hashed assets first, then mutable files such as the PDF, then HTML. After CloudFront invalidation it compares the public home page, HTML résumé and PDF with the exact build artifact. Running setup again on an unchanged `main` requests a release for the verified target.

To see the target before connecting GitHub, run this command. It performs read-only checks in AWS and can prompt for local tool installation or AWS sign-in.

```bash
bash setup.sh --inspect
```

The account used for setup needs read access to CloudFront distributions, the bucket and the two sample files, as well as permission to inspect or create the publisher identity stack and its IAM resources. The supported origin is a virtual-hosted S3 REST or S3 website endpoint. A path such as `/portfolio` scopes uploads to that prefix. Ambiguous aliases, a disabled distribution, and behaviors that send paths to different origins stop discovery. Correct the AWS profile or inspect that routing before continuing. [CloudFront hostname selection](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html) · [CloudFront origin configuration](https://docs.aws.amazon.com/cli/latest/reference/cloudfront/get-distribution-config.html)

### Repository and AWS choices

| Goal | Command |
| --- | --- |
| Use a specific AWS profile for discovery | `AWS_PROFILE=saas-admin bash setup.sh --inspect` |
| Choose another repository name | `bash setup.sh --repo my-resume` |
| Create a public repository | `bash setup.sh --repo my-resume --public` |
| Use an organization repository you administer | `bash setup.sh --repo YOUR_ORG/my-resume` |

An explicit AWS profile or exported credentials take precedence. Otherwise setup selects the `first-light` profile or your sole configured profile, and asks you to choose if several others exist. On a new workstation it offers IAM Identity Center or AWS console sign-in. Existing repositories keep their visibility and Git history.

The live-site path can discover the original AWS-generated bucket even when the hosting stack has a custom name. Optionally set `STACK_NAME` to check that a particular stack’s `DistributionId` and `SiteBucketName` outputs match the discovered site. `SITE_BUCKET_NAME` can likewise assert the expected bucket. `GITHUB_STACK_NAME` selects a separate publisher identity stack if you use custom naming. Reruns stop if a saved target has moved.

### GitHub Actions and AWS access

| Event | Result |
| --- | --- |
| Pull request or manual **Validate site** | Checks deployment scripts and CloudFormation templates, installs locked dependencies, checks Astro and Svelte, builds the site and runs the Chromium suite. |
| Push to `main` or manual **Deploy site** on `main` | Runs the checks with final-content validation, saves the build as a release artifact, downloads it by ID and publishes it to the configured target. |

The workflow prefers GitHub’s `production` environment and honors its protection rules. If the private repository’s plan excludes environments, setup can bind its publishing job directly to `main`. Moving an existing protected installation to branch-based access requires confirmation. AWS trust checks the repository and owner IDs, the exact subject, audience and `refs/heads/main`, plus the environment claim when applicable. Set `GITHUB_SUBJECT` if your organization customizes its subject. [GitHub deployment environments](https://docs.github.com/en/rest/deployments/environments) · [GitHub OIDC subjects](https://docs.github.com/en/actions/reference/security/oidc) · [AWS condition keys](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_iam-condition-keys.html)

| Actions variable | Purpose |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | Role the publishing job assumes. Stored in the production environment or at repository level for branch-based releases. |
| `AWS_BOOTSTRAP_STACK` | Identity stack containing the binding for this release. Stored alongside the role ARN. |
| `FIRST_LIGHT_RELEASE_CONTEXT` | Repository variable selecting `environment`, `branch` or, during fresh provisioning, `awaiting-dns`. |

Production runs are serialized. A run for an older commit stops if `main` has moved. Artifacts remain available for seven days. To release the current commit again from the checkout, run `gh workflow run deploy.yml --ref main`.

## Provisioning a genuinely new installation

Use this separate entry point for a new site that has no existing public routing, or to resume a previous fresh installation.

```bash
bash setup.sh --new-site
```

This path uses the `first-light-github-oidc` identity stack and the `first-light-site` hosting stack in `us-east-1`. On first install it discovers or creates public Route 53 zones for `liamshermanparris.ca` and `liamshermanparris.com`. If registrar delegation is pending, it prints the assigned nameservers, pushes the source and enables CI. Once delegation takes effect, rerun `bash setup.sh --new-site`.

The first managed release provisions the certificate, distribution and private versioned bucket, uploads the files, and then enables the public aliases. Later managed releases apply the hosting template and prune retired HTML routes in the dedicated bucket. New AWS hosting and hosted zones use the selected account’s billing. You can specify `STACK_NAME`, `GITHUB_STACK_NAME`, `SITE_BUCKET_NAME`, `PRIMARY_HOSTED_ZONE_ID` and `SECONDARY_HOSTED_ZONE_ID` when provisioning.

## Workstation publishing and recovery

If validation fails, setup prints the failed step, any available GitHub failure annotations, and the command for the full log. On a Chromium failure, open the run’s `chromium-failure-…` artifact for the Playwright error context and any retry traces. Correct the reported issue and run `bash setup.sh` from the updated checkout to release the fix.

With Node from `.nvmrc`, npm and the AWS tools installed, `AWS_PROFILE=saas-admin npm run deploy` builds and publishes to the existing site. Substitute the profile selected during setup. `npm run deploy:ci` publishes a validated local `dist/` with an existing AWS session. `npm run doctor` reports the active identity and live target. The project commands find the user-local AWS CLI installed by setup. Coordinate workstation uploads with any in-progress Actions release.

For a content rollback, revert the release commit on `main` and push. Files already in the live bucket outside the new build remain available. If a release fails after upload or invalidation, inspect the failed step and public URL in the run log, then rerun the current release. If the distribution or origin was intentionally migrated, inspect it with `bash setup.sh --inspect`. To establish a new binding after confirming the migration, choose a new `GITHUB_STACK_NAME` and rerun setup. A fresh binding repeats the S3 content comparison.
