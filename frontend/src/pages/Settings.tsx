import React from 'react'
import { WorkspaceHeader } from '../components/UI/Shell'
import { Panel, PanelBody, PanelHeader } from '../components/UI/Panel'
import { ThemeToggle } from '../components/UI/ThemeToggle'
import { useTheme } from '../theme/ThemeContext'

export function Settings() {
  const { theme, resolved } = useTheme()
  return (
    <div className="p-5 lg:p-7">
      <WorkspaceHeader label="Account" title="Settings" description="Preferences for this browser." />
      <div className="grid max-w-3xl gap-4">
        <Panel><PanelHeader label="Appearance" title="Theme" />
          <PanelBody className="space-y-3">
            <ThemeToggle withLabels />
            <p className="text-[12px] leading-relaxed text-ink-500">
              Currently <b className="text-ink-700">{theme}</b>{theme === 'system' && <> (following your device: <b className="text-ink-700">{resolved}</b>)</>}. Changing the theme never resets a simulation or signs you out.
            </p>
          </PanelBody></Panel>
        <Panel><PanelHeader label="Privacy" title="What is stored where" />
          <PanelBody><ul className="space-y-1.5 text-[12px] leading-relaxed text-ink-600">
            <li>• <b>This browser:</b> only your theme choice. It is not sensitive.</li>
            <li>• <b>Memory only:</b> your short-lived access token. It disappears when you close or reload the tab, and is renewed silently from a secure cookie.</li>
            <li>• <b>Secure cookie:</b> an HttpOnly refresh cookie that page scripts cannot read.</li>
            <li>• <b>Server database:</b> your account, hashed password, simulation history, quiz results and progress.</li>
          </ul></PanelBody></Panel>
      </div>
    </div>
  )
}
