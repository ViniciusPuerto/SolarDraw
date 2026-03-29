import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'maplibre-gl/dist/maplibre-gl.css'
import './index.css'
import App from './App.tsx'
import { AppDndProvider } from './providers/AppDndProvider.tsx'
import { WorkspaceProvider } from './workspace/WorkspaceProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppDndProvider>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </AppDndProvider>
  </StrictMode>
)
