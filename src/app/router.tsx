import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppShell } from './AppShell'
import { RequireAuth, RequireProfile } from './guards'
import { NotFound, RouteError } from './fallbacks'

// Route table. Owned by Developer 2. Every page is lazy-loaded so the map library only
// downloads on the map tab. Feature owners fill in their page files; they don't edit this
// file unless a new route is agreed.

const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      // Public
      { path: '/welcome', lazy: page(() => import('../features/welcome/WelcomePage')) },
      { path: '/signin', lazy: page(() => import('../features/welcome/SignInPage')) },
      { path: '/u/:handle', lazy: page(() => import('../features/profile/PublicProfilePage')) },

      // Signed in
      {
        element: <RequireAuth />,
        children: [
          { path: '/onboarding', lazy: page(() => import('../features/onboarding/OnboardingPage')) },
          {
            element: <RequireProfile />,
            children: [
              {
                element: <AppShell />,
                children: [
                  // The map itself is rendered by AppShell and kept alive across tabs.
                  { index: true, element: null },
                  { path: '/discoveries', lazy: page(() => import('../features/discoveries/DiscoveriesPage')) },
                  { path: '/passport', lazy: page(() => import('../features/passport/PassportPage')) },
                  { path: '/achievements', lazy: page(() => import('../features/achievements/AchievementsPage')) },
                  { path: '/me', lazy: page(() => import('../features/profile/MePage')) },
                ],
              },
              // Full screen, no tab bar.
              { path: '/wrapped', lazy: page(() => import('../features/wrapped/WrappedPage')) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
