import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Auth from './Auth.jsx'
import User from './User.jsx'
import Topic from './Topic.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Auth />
    <User />
    <Topic />
    <App />
  </StrictMode>,
)
