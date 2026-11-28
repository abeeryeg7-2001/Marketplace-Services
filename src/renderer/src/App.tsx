import { useCallback, useEffect, useState } from 'react'
import type { Settings, Store } from '@shared/types'
import { I18nProvider, translate } from '@/i18n'
import { ToastProvider } from '@/ui/overlay'
import { api } from '@/lib/api'
import { AppProvider } from '@/state'
import { Shell } from '@/shell/Shell'
import { SetupPage } from '@/pages/SetupPage'

function applyTheme(theme: Settings['theme']) {
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme
}

export function App() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [stores, setStores] = useState<Store[]>([])
  const [fatal, setFatal] = useState<string | null>(null)

  const reloadStores = useCallback(async () => setStores(await api.stores.list()), [])
  useEffect(() => {
    Promise.all([api.settings.get(), api.stores.list()])
      .then(([s, st]) => {
        setSettings(s)
        setStores(st)
      })
      .catch((e) => setFatal(String(e)))
  }, [])
  useEffect(() => {
    if (settings) {
      applyTheme(settings.theme)
      document.title = translate(settings.lang, 'app.name')
    }
  }, [settings])

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings(await api.settings.set(patch))
  }, [])

  if (fatal) return <pre className="p-6 text-danger">{fatal}</pre>
  if (!settings) return null
  return (
    <I18nProvider lang={settings.lang}>
      <ToastProvider closeLabel={translate(settings.lang, 'common.close')}>
        <AppProvider value={{ settings, updateSettings, stores, reloadStores }}>
          {settings.setupDone ? <Shell /> : <SetupPage onDone={async () => { await reloadStores(); setSettings(await api.settings.get()) }} />}
        </AppProvider>
      </ToastProvider>
    </I18nProvider>
  )
}
