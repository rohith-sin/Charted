import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { Amplify } from 'aws-amplify'
import { Authenticator } from '@aws-amplify/ui-react'
import '@aws-amplify/ui-react/styles.css'
// Written by `npx ampx sandbox`; git-ignored. Deploy your sandbox once before `npm run dev`.
import outputs from '../amplify_outputs.json'
import { router } from './app/router'
import { registerServiceWorker } from './pwa/register'
import './styles/tokens.css'
import './styles/global.css'
import './styles/cosmos.css'
// The signed-in app's design (scoped to .x-ui; the landing page is outside it).
import './styles/expedition.css'

Amplify.configure(outputs)
registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Authenticator.Provider>
      <RouterProvider router={router} />
    </Authenticator.Provider>
  </StrictMode>,
)
