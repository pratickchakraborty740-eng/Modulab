import React, { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { DashboardLayout } from './layouts/DashboardLayout'
import { ModulationLabLayout } from './layouts/ModulationLabLayout'
import { DashboardRedirect, FullPageSpinner, PublicOnly, RequireAuth, RequireRole } from './auth/guards'
import { NotFound } from './pages/NotFound'

// Route-level code splitting keeps the first load small; heavy pages (charts, ML) load on demand.
const page = <T extends Record<string, React.ComponentType<any>>>(loader: () => Promise<T>, name: keyof T) =>
  lazy(() => loader().then((m) => ({ default: m[name] as React.ComponentType<any> })))

const Home = page(() => import('./pages/Home'), 'Home')
const HowItWorks = page(() => import('./pages/HowItWorks'), 'HowItWorks')
const About = page(() => import('./pages/About'), 'About')
const Login = page(() => import('./pages/Login'), 'Login')
const Register = page(() => import('./pages/Register'), 'Register')
const ForgotPassword = page(() => import('./pages/ForgotPassword'), 'ForgotPassword')
const ResetPassword = page(() => import('./pages/ResetPassword'), 'ResetPassword')
const StudentDashboard = page(() => import('./pages/StudentDashboard'), 'StudentDashboard')
const InstructorDashboard = page(() => import('./pages/InstructorDashboard'), 'InstructorDashboard')
const AdminDashboard = page(() => import('./pages/AdminDashboard'), 'AdminDashboard')
const Learn = page(() => import('./pages/Learn'), 'Learn')
const ModulationLabOverview = page(() => import('./pages/ModulationLabOverview'), 'ModulationLabOverview')
const ModulationLab = page(() => import('./pages/ModulationLab'), 'ModulationLab')
const Simulator = page(() => import('./pages/Simulator'), 'Simulator')
const Constellation = page(() => import('./pages/Constellation'), 'Constellation')
const BerAnalysis = page(() => import('./pages/BerAnalysis'), 'BerAnalysis')
const AdaptiveModulation = page(() => import('./pages/AdaptiveModulation'), 'AdaptiveModulation')
const VirtualLab = page(() => import('./pages/VirtualLab'), 'VirtualLab')
const AIPrediction = page(() => import('./pages/AIPrediction'), 'AIPrediction')
const DatasetGenerator = page(() => import('./pages/DatasetGenerator'), 'DatasetGenerator')
const Quiz = page(() => import('./pages/Quiz'), 'Quiz')
const History = page(() => import('./pages/History'), 'History')
const Reports = page(() => import('./pages/Reports'), 'Reports')
const Profile = page(() => import('./pages/Profile'), 'Profile')
const Settings = page(() => import('./pages/Settings'), 'Settings')

/** Every URL in the application. Access rules here are UX only; the backend enforces the same rules independently. */
export function AppRoutes() {
  return (
    <Suspense fallback={<FullPageSpinner label="Loading…" />}>
      <Routes>
        <Route element={<AppLayout />}>
          {/* Public */}
          <Route index element={<Home />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="about" element={<About />} />
          <Route element={<AuthLayout />}>
            <Route element={<PublicOnly />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="reset-password" element={<ResetPassword />} />
          </Route>

          {/* Signed-in users */}
          <Route element={<RequireAuth />}>
            <Route path="dashboard">
              <Route index element={<DashboardRedirect />} />
              <Route element={<DashboardLayout />}>
                <Route path="student" element={<RequireRole roles={['student']} />}><Route index element={<StudentDashboard />} /></Route>
                <Route path="instructor" element={<RequireRole roles={['instructor', 'admin']} />}><Route index element={<InstructorDashboard />} /></Route>
                <Route path="admin" element={<RequireRole roles={['admin']} />}><Route index element={<AdminDashboard />} /></Route>
              </Route>
            </Route>

            <Route path="learn" element={<Learn />} />
            <Route path="modulation-lab" element={<ModulationLabLayout />}>
              <Route index element={<ModulationLabOverview />} />
              <Route path=":scheme" element={<ModulationLab />} />
            </Route>
            <Route path="channel-simulator" element={<Simulator />} />
            <Route path="constellation-lab" element={<Constellation />} />
            <Route path="ber-analysis" element={<BerAnalysis />} />
            <Route path="adaptive-modulation" element={<AdaptiveModulation />} />
            <Route path="virtual-lab" element={<VirtualLab />} />
            <Route path="virtual-lab/:experimentId" element={<VirtualLab />} />
            <Route path="ai-ml-lab" element={<AIPrediction />} />
            <Route path="dataset-generator" element={<DatasetGenerator />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="quiz/:experimentId" element={<Quiz />} />
            <Route path="history" element={<History />} />
            <Route path="reports" element={<Reports />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
