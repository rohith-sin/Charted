import { defineBackend } from '@aws-amplify/backend'
import { Fn, RemovalPolicy, Stack, Tags } from 'aws-cdk-lib'
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb'
import { auth } from './auth/resource'
import { data } from './data/resource'
import { checkIn } from './functions/check-in/resource'
import { profile } from './functions/profile/resource'

const backend = defineBackend({
  auth,
  data,
  checkIn,
  profile,
})

// The functions write the model tables directly (clients can only read their own rows).
const t = backend.data.resources.tables
for (const fn of [backend.checkIn, backend.profile]) {
  fn.addEnvironment('PROFILE_TABLE', t.UserProfile.tableName)
  fn.addEnvironment('VISIT_TABLE', t.Visit.tableName)
  fn.addEnvironment('ACHIEVEMENT_TABLE', t.UserAchievement.tableName)
  fn.addEnvironment('HANDLE_TABLE', t.Handle.tableName)
  for (const table of [t.UserProfile, t.Visit, t.UserAchievement, t.Handle]) {
    table.grantReadWriteData(fn.resources.lambda)
  }
}

// The destination catalogue and badge rules as data (see amplify/functions/_shared/catalogue.ts).
// Filled by `npx tsx scripts/sync-catalogue.ts`; until then the functions use the bundled
// catalogue. Nothing but these two functions can read it: no AppSync model, no client access.
// DESTROY on delete: the source of truth for its content is shared/catalogue in git.
const dataStack = Stack.of(backend.checkIn.resources.lambda) // the "data" stack (resourceGroupName)
const catalogueTable = new Table(dataStack, 'CatalogueTable', {
  partitionKey: { name: 'pk', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.DESTROY,
})
for (const fn of [backend.checkIn, backend.profile]) {
  fn.addEnvironment('CATALOGUE_TABLE', catalogueTable.tableName)
  catalogueTable.grantReadData(fn.resources.lambda)
}

// Secret for "?" marker ids and search-area offsets. MARKER_SECRET from the deploy environment
// wins; otherwise the random UUID inside this stack's ARN, which is stable for the stack's
// lifetime, unique per sandbox or branch, and never sent to clients.
backend.checkIn.addEnvironment(
  'MARKER_SECRET',
  process.env.MARKER_SECRET || Fn.select(2, Fn.split('/', Stack.of(backend.checkIn.resources.lambda).stackId)),
)

// For scripts/sync-catalogue.ts. Only a name: clients have no permission on the table.
backend.addOutput({ custom: { catalogueTableName: catalogueTable.tableName } })

// Tag every taggable resource in every nested stack, for cost tracking and cleanup.
Tags.of(backend.stack).add('project', 'charted')
