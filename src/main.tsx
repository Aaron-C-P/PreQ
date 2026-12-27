import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Chart } from 'chart.js'
import './index.css'
import App from './App.tsx'

// Mid-grey axis text and faint grid lines read on both light and dark backgrounds.
Chart.defaults.color = '#8492a6'
Chart.defaults.borderColor = 'rgba(132, 146, 166, 0.2)'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
