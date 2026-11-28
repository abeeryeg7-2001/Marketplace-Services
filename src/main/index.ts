import { app, BrowserWindow, Menu, shell } from 'electron'
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openDb, type Db } from './db'
import { getSettings } from './repo/core'
import { registerIpc, type AppContext } from './ipc'

// Tests and portable setups can point the app at another data folder.
if (process.env.MARSAD_DATA_DIR) app.setPath('userData', process.env.MARSAD_DATA_DIR)

let win: BrowserWindow | null = null

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })
  app.whenReady().then(start)
}

function createWindow(db: Db): BrowserWindow {
  const settings = getSettings(db)
  const w = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    title: settings.lang === 'ar' ? 'مرصد' : 'Marsad',
    backgroundColor: settings.theme === 'dark' ? '#111413' : '#f5f4ef',
    autoHideMenuBar: true,
    // Window and taskbar icon (also covers builds where the .exe itself could not be stamped)
    icon: app.isPackaged ? join(process.resourcesPath, 'icon.png') : join(__dirname, '../../build/icon.png'),
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  })
  w.once('ready-to-show', () => w.show())
  // No popups, no navigation away from the app. Links to marketplace pages open in the user's browser.
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  w.webContents.on('will-navigate', (e, url) => {
    const dev = process.env['ELECTRON_RENDERER_URL']
    if (!(dev && url.startsWith(dev)) && !url.startsWith('file://')) e.preventDefault()
  })
  if (process.env['ELECTRON_RENDERER_URL']) void w.loadURL(process.env['ELECTRON_RENDERER_URL'])
  else void w.loadFile(join(__dirname, '../renderer/index.html'))
  return w
}

function start() {
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const dataPath = join(dir, 'marsad.sqlite')
  const ctx: AppContext = {
    db: openDb(dataPath),
    dataPath,
    backup: (dest) => {
      if (existsSync(dest)) rmSync(dest)
      ctx.db.prepare('vacuum into ?').run(dest)
    },
    restore: async (src) => {
      // Check it is one of our backups before touching anything.
      const probe = new DatabaseSync(src, { readOnly: true })
      try {
        const v = probe.prepare("select value from meta where key = 'schema_version'").get() as { value: string } | undefined
        if (!v) throw new Error('This file is not a Marsad backup.')
        probe.prepare('select count(*) from products').get()
      } finally {
        probe.close()
      }
      ctx.db.close()
      for (const suffix of ['-wal', '-shm']) if (existsSync(dataPath + suffix)) rmSync(dataPath + suffix)
      copyFileSync(src, dataPath)
      app.relaunch()
      app.exit(0)
    }
  }

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []),
      { role: 'editMenu' as const },
      { role: 'viewMenu' as const, submenu: [{ role: 'reload' as const }, { role: 'resetZoom' as const }, { role: 'zoomIn' as const }, { role: 'zoomOut' as const }, { type: 'separator' as const }, { role: 'togglefullscreen' as const }, ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' as const }])] },
      { role: 'windowMenu' as const }
    ])
  )

  registerIpc(ctx, () => win)
  win = createWindow(ctx.db)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) win = createWindow(ctx.db)
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
  app.on('will-quit', () => {
    try {
      ctx.db.exec('pragma wal_checkpoint(truncate)')
      ctx.db.close()
    } catch {
      /* already closed */
    }
  })
}
