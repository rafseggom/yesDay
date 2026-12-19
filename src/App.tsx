import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { RootLayout } from '@/components/layout/RootLayout'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        // El panel privado se carga de forma diferida para que la web
        // publica no descargue su codigo.
        path: 'admin',
        lazy: async () => {
          const { AdminPage } = await import('@/pages/AdminPage')
          return { Component: AdminPage }
        },
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <RouterProvider router={router} />
      </LazyMotion>
    </MotionConfig>
  )
}
