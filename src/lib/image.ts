import { uid } from '../db/db'
import type { MediaItem } from '../db/types'

/** Verkleinert ein Foto auf max. 1600 px (JPEG), damit Backups klein bleiben. */
export async function imageToMedia(file: File, max = 1600): Promise<MediaItem> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Bild konnte nicht gelesen werden.'))), 'image/jpeg', 0.85))
  return { id: uid(), blob, kind: 'image', createdAt: Date.now() }
}
