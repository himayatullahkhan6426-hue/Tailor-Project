import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './styles/dark.css'
import { applyTheme, getSavedTheme } from './utils/theme'
import DatabaseInitializer from './components/DatabaseInitializer'
import DatabaseErrorBoundary from './components/DatabaseErrorBoundary'

applyTheme(getSavedTheme())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DatabaseErrorBoundary>
      <DatabaseInitializer>
        <App />
      </DatabaseInitializer>
    </DatabaseErrorBoundary>
  </StrictMode>,
)
