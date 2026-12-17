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

## 2. AWS account: one shared account

The team uses **one AWS account** with **$100 in credits** for everything: four personal sandboxes plus the shared demo. The account owner is the team lead.

### Logins (account owner, once)

Give each teammate their own login. Never share the root login or root access keys.

1. Enable **IAM Identity Center** in `ap-south-1`.
2. Create a user for each developer and add them to a group `charted-devs`.
3. Assign the group to the account with the **AdministratorAccess** permission set. It's a short hackathon, and Amplify needs broad permissions.
4. Turn on **MFA on the root user** and lock its credentials away.

### Your profile (each developer, once)

```bash
aws configure sso --profile charted
#   SSO start URL: (from the account owner)   region: ap-south-1   output: json
export AWS_PROFILE=charted
aws sts get-caller-identity      # check that you're the right user before deploying
```

When the SSO session expires, run `aws sso login --profile charted`.

### Region

Use **`ap-south-1` (Mumbai)** for everything. It is closest to Indian users and keeps every resource in one place for cleanup.

### Bootstrap (account owner, once)

Amplify Gen 2 deploys through CDK, so the account must be bootstrapped once:

```bash
npx cdk bootstrap aws://$(aws sts get-caller-identity --query Account --output text)/ap-south-1
```

### Personal sandboxes (each developer)

All sandboxes live in the same account, so **always pass your own name** as the identifier. Otherwise two sandboxes can collide and overwrite each other.

```bash
npm run sandbox -- --identifier <yourname>          # deploy, and watch for changes
npm run sandbox:delete -- --identifier <yourname>   # tear down at the end of each day
```

This writes `amplify_outputs.json`, which is git-ignored. The shared `main` environment is deployed by connecting the GitHub repo to **Amplify Hosting** in the same account.

## 3. Cost guardrails (owner, day 1)

All four developers share one $100 budget, which works out to about $25 each for the hackathon.

1. **Billing → Credits**: confirm the $100 credit is applied and check which services it covers.
2. **AWS Budgets**: create a monthly cost budget of $100 with email alerts to the whole team at 25%, 50%, and 80% (actual) and 100% (forecasted).
3. Turn on **Free Tier usage alerts** in Billing preferences.
4. Avoid always-on resources unless needed: NAT Gateways, RDS, OpenSearch clusters, EC2, ECS/Fargate, Elastic IPs, and large SageMaker/Bedrock usage. Prefer serverless: Lambda, API Gateway, DynamoDB on-demand, S3, CloudFront, Cognito, and Amplify Hosting.
5. Tag every resource with `project=charted`. **Delete your sandbox at the end of each day.** Check **Billing → Bills** daily, filtered by service.

## 4. Git workflow

- `main` stays deployable. Work on `feat/<name>-<topic>` branches and open small PRs.
- Never commit `.env`, keys, or `cdk.out/`. The `.gitignore` already excludes them.
