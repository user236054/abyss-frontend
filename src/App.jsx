import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import MainLayout from './components/MainLayout.jsx';
import AuthenticationPage from './pages/AuthenticationPage.jsx';
import BoardPage from './pages/BoardPage.jsx';
import ComposeTopicPage from './pages/ComposeTopicPage.jsx';
import IdentityPage from './pages/IdentityPage.jsx';
import LexiconPage from './pages/LexiconPage.jsx';
import RegistrationPage from './pages/RegistrationPage.jsx';
import WelcomePage from './pages/WelcomePage.jsx';
// import WellPage from './pages/WellPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route element={<MainLayout />}>
            <Route path="/veillee" element={<BoardPage />} />
            <Route path="/obole" element={<AuthenticationPage />} />
            <Route path="/sceller" element={<RegistrationPage />} />
            {/* <Route path="/puits" element={<WellPage />} /> */}
            <Route path="/lexique" element={<LexiconPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/inhumer" element={<ComposeTopicPage />} />
              <Route path="/sceau" element={<IdentityPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
