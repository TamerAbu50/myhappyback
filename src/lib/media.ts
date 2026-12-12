import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../db/db'

/** Objekt-URL für ein lokal gespeichertes Bild. */
export function useMediaUrl(id?: string) {
  const item = useLiveQuery(() => (id ? db.media.get(id) : undefined), [id])
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!item) { setUrl(undefined); return }
    const u = URL.createObjectURL(item.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [item])
  return url
}
