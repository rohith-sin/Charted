import { defineBackend } from '@aws-amplify/backend'
import { Tags } from 'aws-cdk-lib'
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

// Tag every taggable resource in every nested stack, for cost tracking and cleanup.
Tags.of(backend.stack).add('project', 'charted')
