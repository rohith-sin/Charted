# Developer setup

Commands are given for **Windows PowerShell** first, then for Git Bash / macOS / Linux where they differ.

## 1. Install tools

| Tool | Version | Windows install |
|------|---------|-----------------|
| Git | any recent | `winget install Git.Git` |
| Node.js | **22 LTS** (see `.nvmrc`) | `winget install CoreyButler.NVMforWindows`, then `nvm install 22` and `nvm use 22` |
| npm | comes with Node | n/a |
| AWS CLI | **v2**, recent enough to have `aws login` (check with `aws login help`) | `winget install Amazon.AWSCLI` |
| Python | optional (the stack is TypeScript) | n/a |
| AWS CDK | not needed (Amplify Gen 2 bundles it) | n/a |

Node 22 is required, not just recommended: AWS SDK for JavaScript releases from January 2027 drop Node 20, and `ampx` depends on them.

Install dependencies with `npm install`. **Do not use `npm ci`** for now: it fails with `Missing: @opentelemetry/core@2.0.0 from lock file` because of a packaging bug in Amplify's bundled dependencies (`@aws-amplify/data-construct` and `@aws-amplify/graphql-api-construct`), and it deletes `node_modules` before failing. `npm install` resolves the same tree without errors.

Then run the environment check in **Git Bash** (it is a bash script):

```bash
./scripts/check-env.sh
```

## 2. AWS account: one shared project

The team uses **one AWS account**, created with the *new AWS experience* (AWS Settings at https://settings.aws.com). It is on the **Free plan** with **$100 in credits**, shared by four personal sandboxes and the shared demo. The account owner is the team lead, Rohith Singothu.

What the new AWS experience means for us:

- **Region is fixed to `ap-southeast-2` (Sydney).** AWS assigned it at sign-up, and a service control policy denies every regional API call in any other Region. `ap-south-1` (Mumbai) cannot be used. See [Region](#region).
- **IAM Identity Center is not available** on this kind of account, so there are no SSO start URLs or permission sets. Teammates are invited to the project instead, and the CLI uses `aws login`.
- **No charges, but a hard stop.** The Free plan never bills a card. When the credits reach $0, or six months pass, the **account closes** and all resources become inaccessible. See [Cost guardrails](#3-cost-guardrails-owner-day-1).

### Invite teammates (account owner, once)

1. Open https://settings.aws.com and choose the Charted project.
2. Under **Members**, choose **Invite new team member** and enter each teammate's email.
3. Teammates accept the invitation and sign in with Google, GitHub, Apple or Amazon.

Every member gets admin access to the project's services. Members cannot delete the project or change spend settings. Never share the owner's login.

### Your CLI profile (each developer, once)

Sign in to the AWS console first (with the login you accepted the invitation with), then:

```powershell
# PowerShell
aws configure set region ap-southeast-2 --profile charted
aws configure set output json --profile charted
aws login --profile charted          # opens the browser; choose your active console session
aws sts get-caller-identity --profile charted
```

`get-caller-identity` must show the Charted account ID (pinned in the team chat) and an `assumed-role/AccountFullAccessRole/...` ARN. If it shows another account, stop: you are on the wrong profile.

Make `charted` the default profile for your shell, so `ampx` and the SDK pick it up:

```powershell
# PowerShell: this terminal only
$env:AWS_PROFILE = "charted"
# PowerShell: every new terminal (run once, then open a new terminal)
setx AWS_PROFILE charted
```

```bash
# Git Bash / macOS / Linux
export AWS_PROFILE=charted
```

`aws login` keeps short-term credentials in `%USERPROFILE%\.aws\login\cache` and refreshes them automatically for up to 12 hours. When they expire, run `aws login --profile charted` again. If the browser cannot reach `localhost` (for example over remote desktop or SSH), use `aws login --profile charted --remote`.

Do **not** create IAM users or access keys for this account. If you have old access keys in `%USERPROFILE%\.aws\credentials` under `[default]`, they belong to another account; always use `--profile charted` or set `AWS_PROFILE`.

### Region

Use **`ap-southeast-2` (Sydney)** for everything. It is the only Region this account can use; requests to `ap-south-1` and other Regions are denied by policy. Global services (IAM, CloudFront, Budgets) still work.

For users in India, the static frontend is served by Amplify Hosting through CloudFront edge locations in India, so page loads stay fast. API calls to AppSync and Cognito go to Sydney and add some latency, which is acceptable for the hackathon.

### Bootstrap (account owner, once, needs team approval)

**Status: done on 2026-12-17** (`CDKToolkit` stack, bootstrap version 34, tagged `project=charted`). You only need this section if the stack is ever deleted.

Amplify Gen 2 deploys through CDK, so the account must be bootstrapped once in Sydney. This creates a `CDKToolkit` CloudFormation stack (an S3 bucket, an ECR repository and IAM roles) that costs cents per month.

Replace `<account-id>` with the Charted account ID (pinned in the team chat). The command is the same in PowerShell and Bash:

```
npx cdk bootstrap aws://<account-id>/ap-southeast-2 --profile charted --tags project=charted
```

If you skip this, the first `npm run sandbox` reports that the Region has not been bootstrapped and links to the console to do it.

### Personal sandboxes (each developer)

All sandboxes live in the same account, so **always pass your own name** as the identifier. Otherwise two sandboxes can collide and overwrite each other.

```powershell
npm install
npm run sandbox -- --identifier <yourname> --profile charted          # deploy, and watch for changes
npm run sandbox:delete -- --identifier <yourname> --profile charted   # tear down when you are done
```

This writes `amplify_outputs.json`, which is git-ignored. The frontend imports it, so **`npm run dev`, `npm run build` and `npm run typecheck` fail on a fresh clone until you have deployed your sandbox once**. Then run the app locally:

```powershell
npm run dev        # http://localhost:5173: create an account, confirm the emailed code, finish onboarding
```

After your first deploy, cap the log retention of your sandbox's helper Lambdas at 7 days. Their log groups are created outside CloudFormation and otherwise never expire. Run this in Git Bash, again after any redeploy that adds functions:

```bash
./scripts/set-log-retention.sh <yourname>
```

Use your first name in lowercase as the identifier (`rohith`, `sachin`, `jeevan`, `devesh`). Use `--once` (for example `npm run sandbox -- --identifier <yourname> --profile charted --once`) to deploy without leaving a file watcher running. The shared `main` environment is deployed by connecting the GitHub repo to **Amplify Hosting** in the same account (Region `ap-southeast-2`).

### Map API key

The map uses one shared Amazon Location API key (map tiles only). Put it in a git-ignored `.env.local` file in the repo root:

```
VITE_LOCATION_API_KEY=<key from the team chat>
```

See [TASKS.md](../TASKS.md) for who owns what during the hackathon, and [`docs/prompts/`](prompts/README.md) for each developer's Claude Code prompt.

## 3. Cost guardrails (owner, day 1)

All four developers share $100, about $25 each. On the Free plan, overspending does not create a bill: it **closes the account** when the credits run out. Treat the credit balance as a hard limit.

1. **AWS Settings → Credits**: check the remaining balance and end date. Look at it every day.
2. **AWS Budgets** (Billing and Cost Management): create a monthly cost budget of **$100** that **excludes credits**, otherwise net spend stays at $0 and the alerts never fire. Email the whole team at **$25, $50 and $75 actual** and **$90 forecasted**.
   **Status: created on 2026-12-17** as `charted-monthly-100`. For now it only emails the account owner. To add teammates, open AWS Budgets, edit each of the four alerts in `charted-monthly-100`, and add their email addresses.
3. **Billing preferences**: turn on **Free Tier usage alerts**.
4. **Do not create** always-on or expensive resources: NAT Gateways, EC2, RDS / Aurora, OpenSearch (including Amplify's OpenSearch search integration), ElastiCache, ECS / Fargate, SageMaker endpoints, AppSync caching, or Elastic IPs. Stay serverless: Lambda, AppSync, DynamoDB on-demand, S3, Cognito, Amplify Hosting.
5. **Amazon Bedrock** and **Amazon Location Service** are billed per request. Use small models (for example Amazon Nova Micro or Lite) with a low `maxTokens`, never call them in loops or on every render, and cache Location results.
6. Tag every resource with `project=charted`. Keep at most one sandbox per developer, delete it when you no longer need it, and delete all sandboxes at the end of the hackathon.

## 4. Git workflow

- `main` stays deployable. Work on `feat/<name>-<topic>` branches and open small PRs.
- Never commit `.env`, keys, `amplify_outputs.json` or `cdk.out/`. The `.gitignore` already excludes them.
