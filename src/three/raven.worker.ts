import { drive, type Command } from './driver'

let send: ((command: Command) => void) | undefined
self.onmessage = ({ data }: MessageEvent<Command | { type: 'init', canvas: OffscreenCanvas }>) => {
  if (data.type === 'init') send = drive(data.canvas, () => self.postMessage('ready'))
  else send?.(data)
}
