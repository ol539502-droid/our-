import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/fira-sans-extra-condensed/800.css'
import './index.css'
import App from './App.jsx'

// The file with the rare symbols. If it came in the middle of a scroll, the whole page would be laid out again.
document.fonts.load('800 1em "Fira Sans Extra Condensed"', '→')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
