# Developer setup

## 1. Install tools

| Tool | Version | Install |
|------|---------|---------|
| Git | any recent | https://git-scm.com |
| Node.js | 22 LTS (see `.nvmrc`) | `nvm install && nvm use` |
| npm | comes with Node | n/a |
| Python | 3.11+ (optional; the stack is TypeScript) | https://python.org |
| AWS CLI | **v2** | https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html |
| AWS CDK | not needed (Amplify Gen 2 bundles it) | n/a |

Then run `./scripts/check-env.sh`.

## 2. AWS accounts: four accounts, $100 each

Each developer has their own AWS account with $100 in credits. **Credits belong to the account they were redeemed in**, so we spread the load deliberately:

| Account | Purpose |
|---------|---------|
| Account 1 (team lead) | **Shared** `dev` + final demo (`prod`) stack. Hosts the live hackathon demo. |
| Accounts 2–4 | Personal sandboxes (`dev-<name>`) for each developer's experiments. |
| Any spare account | **Fallback**: if Account 1's credits run low, redeploy the stack there. Everything is infrastructure as code, so this is a single `deploy` command. |

### Profiles: switching between accounts

Never hard-code keys or account IDs. Every account gets a **named AWS CLI profile**, and you choose one with `AWS_PROFILE`.

```bash
# One-time, per account (IAM Identity Center / SSO, preferred):
aws configure sso --profile charted-shared
aws configure sso --profile charted-<yourname>

# Or with an IAM user's access keys (NOT root keys):
aws configure --profile charted-<yourname>
#   region: ap-south-1   output: json
```

Switching accounts:

```bash
export AWS_PROFILE=charted-<yourname>   # your sandbox
export AWS_PROFILE=charted-shared       # team account
aws sts get-caller-identity             # ALWAYS check before deploying
```

To work in the shared account, the owner creates an IAM user (or Identity Center user) for each teammate. Do not share the owner's login or root credentials.

### Region

Use **`ap-south-1` (Mumbai)** for everything. It is closest to Indian users and keeps every resource in one place for cleanup.

### First deploy in each account

Amplify Gen 2 deploys through CDK, so each account and region must be **bootstrapped once**:

```bash
export AWS_PROFILE=charted-<yourname>
npx cdk bootstrap aws://$(aws sts get-caller-identity --query Account --output text)/ap-south-1
npm run sandbox
```

`npm run sandbox` gives each developer an isolated backend in their own account and writes `amplify_outputs.json`, which is git-ignored. The shared `dev`/`prod` environment is deployed by connecting the GitHub repo to **Amplify Hosting** in the shared account.

## 3. Cost guardrails (do this on day 1, in EVERY account)

1. **Billing → Credits**: confirm the $100 credit is applied and check which services it covers.
2. **AWS Budgets**: create a monthly cost budget of $100 with email alerts at 25%, 50%, and 80% (actual) and 100% (forecasted).
3. Turn on **Free Tier usage alerts** in Billing preferences.
4. Avoid always-on resources unless needed: NAT Gateways, RDS, OpenSearch clusters, EC2, ECS/Fargate, Elastic IPs, and large SageMaker/Bedrock usage. Prefer serverless: Lambda, API Gateway, DynamoDB on-demand, S3, CloudFront, Cognito, and Amplify Hosting.
5. Tag every resource with `project=charted` and `stage=<stage>`. Run `npm run sandbox:delete` at the end of each day.

## 4. Git workflow

- `main` stays deployable. Work on `feat/<name>-<topic>` branches and open small PRs.
- Never commit `.env`, keys, or `cdk.out/`. The `.gitignore` already excludes them.
