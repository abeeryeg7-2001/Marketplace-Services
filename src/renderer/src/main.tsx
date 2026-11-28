import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'

const DesignPage = lazy(() => import('./pages/DesignPage').then((m) => ({ default: m.DesignPage })))
const App = lazy(() => import('./App').then((m) => ({ default: m.App })))

const isDesign = location.hash.startsWith('#/design')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>{isDesign ? <DesignPage /> : <App />}</Suspense>
  </StrictMode>
)
