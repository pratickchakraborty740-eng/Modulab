import React from 'react'
import { Link, Outlet } from 'react-router-dom'
import { LogoMark } from '../components/brand/Logo'

/** Centred card layout for login, registration and password recovery. */
export function AuthLayout() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-xl flex-col justify-center px-4 py-10">
      <div className="mb-5 flex items-center justify-center gap-2.5">
        <LogoMark size={30} className="text-mark" />
        <span className="font-cond text-[22px] font-bold text-ink-900">ModuLab</span>
      </div>
      <div className="border border-chassis-300 bg-chassis-50 shadow-panel"><Outlet /></div>
      <p className="mt-4 text-center text-[12px] text-ink-500">
        <Link to="/" className="hover:underline">← Back to home</Link>
      </p>
    </div>
  )
}
