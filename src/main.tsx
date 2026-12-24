import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { initInstall, setPrompt } from './lib/install'

window.addEventListener('beforeinstallprompt', (e: any) => {
  e.preventDefault()
  ;(window as any).__bip = e
  ;(window as any).__bipFired = true
  setPrompt(e)
})

createRoot(document.getElementById('root')!).render(<App />)

initInstall()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
