import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

if (Capacitor.isNativePlatform()) {
  // Android geri tusu: uygulama icinde geri git, ana ekrandaysa cik
  CapApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack && window.location.hash.split('/').length > 3) window.history.back()
    else CapApp.exitApp()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
