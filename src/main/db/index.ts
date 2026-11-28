import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import init001 from './001_init.sql?raw'

export type Db = DatabaseSync
export type Params = Record<string, SQLInputValue> | SQLInputValue[]

const MIGRATIONS: Array<{ version: number; sql: string }> = [{ version: 1, sql: init001 }]

export function openDb(path: string): Db {
  const db = new DatabaseSync(path)
  db.exec('pragma foreign_keys = on; pragma busy_timeout = 3000;')
  if (path !== ':memory:') db.exec('pragma journal_mode = wal; pragma synchronous = normal;')
  migrate(db)
  return db
}

function migrate(db: Db) {
  db.exec('create table if not exists meta (key text primary key, value text not null)')
  const row = db.prepare("select value from meta where key = 'schema_version'").get() as { value: string } | undefined
  let current = row ? Number(row.value) : 0
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue
    tx(db, () => {
      db.exec(m.sql.replace(/pragma journal_mode = wal;/i, ''))
      db.prepare("insert into meta (key, value) values ('schema_version', ?) on conflict(key) do update set value = excluded.value").run(String(m.version))
    })
    current = m.version
  }
}

let depth = 0
/** Runs fn in a transaction (nested calls join the outer one). */
export function tx<T>(db: Db, fn: () => T): T {
  if (depth > 0) return fn()
  depth++
  db.exec('begin')
  try {
    const out = fn()
    db.exec('commit')
    return out
  } catch (e) {
    db.exec('rollback')
    throw e
  } finally {
    depth--
  }
}

export const uuid = () => randomUUID()
export const nowIso = () => new Date().toISOString()

export function all<T>(db: Db, sql: string, params: Params = []): T[] {
  const st = db.prepare(sql)
  return (Array.isArray(params) ? st.all(...params) : st.all(params)) as T[]
}
export function get<T>(db: Db, sql: string, params: Params = []): T | undefined {
  const st = db.prepare(sql)
  return (Array.isArray(params) ? st.get(...params) : st.get(params)) as T | undefined
}
export function run(db: Db, sql: string, params: Params = []) {
  const st = db.prepare(sql)
  return Array.isArray(params) ? st.run(...params) : st.run(params)
}

export const bool = (v: unknown) => v === 1 || v === true || v === '1'
export const b2i = (v: boolean) => (v ? 1 : 0)
