import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { StatusBar } from '../components/UI/StatusBar'
import { useAuth } from '../auth/AuthContext'
import { SlideBar } from './SlideBar'
import { TopNavRail } from './TopNavRail'

/** Main application layout: navbar, slidebar drawer, top nav rail with back/home, routed content, status strip, and footer. */
export function AppLayout() {
  const { user } = useAuth()
  const [slideBarOpen, setSlideBarOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col bg-chassis-100">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-chassis-50 focus:px-3 focus:py-2 focus:text-ink-900">Skip to content</a>
      <Navbar />
      <SlideBar open={slideBarOpen} onClose={() => setSlideBarOpen(false)} />
      <TopNavRail onToggleSlideBar={() => setSlideBarOpen((o) => !o)} />
      <main id="main" className="flex-1 bg-engineering">
        <div className="mx-auto w-full max-w-[1400px]"><Outlet /></div>
      </main>
      {user && <div className="no-print sticky bottom-0 z-20 border-t border-chassis-300"><StatusBar /></div>}
      <Footer />
    </div>
  )
}

