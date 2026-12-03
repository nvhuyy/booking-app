import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from 'sonner'

import './index.css'
import { router } from './router'
import { QueryProvider } from './providers/query-provider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <RouterProvider router={router} />
      <Toaster richColors closeButton position="bottom-right" />
      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryProvider>
  </StrictMode>,
)
