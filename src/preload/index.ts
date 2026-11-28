import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '@shared/types'

const call = (channel: string) => (...args: unknown[]) => ipcRenderer.invoke(channel, ...args)
const EVENTS = new Set(['prices:progress', 'prices:done', 'alerts:new', 'data:changed'])

const api: Api = {
  app: { info: call('app:info'), openExternal: call('app:openExternal') } as Api['app'],
  settings: { get: call('settings:get'), set: call('settings:set') } as Api['settings'],
  setup: { complete: call('setup:complete') } as Api['setup'],
  stores: { list: call('stores:list'), setEnabled: call('stores:setEnabled'), add: call('stores:add') } as Api['stores'],
  dashboard: { summary: call('dashboard:summary') } as Api['dashboard'],
  products: { list: call('products:list'), stats: call('products:stats'), get: call('products:get'), save: call('products:save'), remove: call('products:remove') } as Api['products'],
  orders: { list: call('orders:list'), get: call('orders:get') } as Api['orders'],
  imports: { pick: call('imports:pick'), run: call('imports:run'), recent: call('imports:recent') } as Api['imports'],
  prices: {
    watches: call('prices:watches'), addWatch: call('prices:addWatch'), updateWatch: call('prices:updateWatch'), removeWatch: call('prices:removeWatch'),
    check: call('prices:check'), history: call('prices:history'), progress: call('prices:progress'), testUrl: call('prices:testUrl')
  } as Api['prices'],
  fees: { list: call('fees:list'), save: call('fees:save'), remove: call('fees:remove') } as Api['fees'],
  ai: { status: call('ai:status'), setKey: call('ai:setKey'), clearKey: call('ai:clearKey'), testKey: call('ai:testKey'), write: call('ai:write'), translate: call('ai:translate') } as Api['ai'],
  drafts: { list: call('drafts:list'), save: call('drafts:save'), remove: call('drafts:remove') } as Api['drafts'],
  alerts: { list: call('alerts:list'), markRead: call('alerts:markRead'), markAllRead: call('alerts:markAllRead') } as Api['alerts'],
  data: { backup: call('data:backup'), restore: call('data:restore'), loadDemo: call('data:loadDemo'), reset: call('data:reset') } as Api['data'],
  on(event, cb) {
    if (!EVENTS.has(event)) return () => {}
    const listener = (_e: unknown, payload: unknown) => cb(payload)
    ipcRenderer.on(event, listener)
    return () => ipcRenderer.removeListener(event, listener)
  }
}

contextBridge.exposeInMainWorld('api', api)
