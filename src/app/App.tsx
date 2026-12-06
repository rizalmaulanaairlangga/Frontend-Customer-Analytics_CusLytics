import { AppRoutes } from './routes'
import { ThemeProvider } from '../contexts/ThemeContext'
import { LanguageProvider } from '../contexts/LanguageContext'
import { AppErrorBoundary } from '../components/AppErrorBoundary'
import { GuestAuthProvider } from '../contexts/GuestAuthContext'

export function App() {
  return <AppErrorBoundary><LanguageProvider><ThemeProvider><GuestAuthProvider><AppRoutes /></GuestAuthProvider></ThemeProvider></LanguageProvider></AppErrorBoundary>
}
