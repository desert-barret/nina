import { reactive } from 'vue'

export type DialogVariant = 'info' | 'danger' | 'warning' | 'success'
export type ToastVariant = 'info' | 'success' | 'danger' | 'warning'

export interface DialogOptions {
  title?: string
  message: string
  variant?: DialogVariant
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
}

export interface ToastOptions {
  message: string
  variant?: ToastVariant
  duration?: number
  title?: string
}

interface DialogEntry extends DialogOptions {
  id: number
  resolve: (ok: boolean) => void
}

interface ToastEntry extends ToastOptions {
  id: number
}

interface DialogState {
  queue: DialogEntry[]
  toasts: ToastEntry[]
}

let counter = 0
const nextId = () => ++counter

export const dialogState = reactive<DialogState>({
  queue: [],
  toasts: [],
})

function pushDialog(opts: DialogOptions, showCancel: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    dialogState.queue.push({
      id: nextId(),
      variant: 'info',
      confirmText: 'Aceptar',
      cancelText: 'Cancelar',
      ...opts,
      showCancel,
      resolve,
    })
  })
}

export function confirmDialog(opts: DialogOptions | string): Promise<boolean> {
  const o = typeof opts === 'string' ? { message: opts } : opts
  return pushDialog(o, true)
}

export function alertDialog(opts: DialogOptions | string): Promise<boolean> {
  const o = typeof opts === 'string' ? { message: opts } : opts
  return pushDialog(o, false)
}

export function resolveDialog(id: number, ok: boolean) {
  const idx = dialogState.queue.findIndex((d) => d.id === id)
  if (idx === -1) return
  const [entry] = dialogState.queue.splice(idx, 1)
  entry.resolve(ok)
}

export function toast(opts: ToastOptions | string): number {
  const o: ToastOptions = typeof opts === 'string' ? { message: opts } : opts
  const entry: ToastEntry = {
    id: nextId(),
    variant: 'info',
    duration: 3500,
    ...o,
  }
  dialogState.toasts.push(entry)
  if (entry.duration && entry.duration > 0) {
    window.setTimeout(() => dismissToast(entry.id), entry.duration)
  }
  return entry.id
}

export function dismissToast(id: number) {
  const idx = dialogState.toasts.findIndex((t) => t.id === id)
  if (idx !== -1) dialogState.toasts.splice(idx, 1)
}

export function useDialog() {
  return {
    confirm: confirmDialog,
    alert: alertDialog,
    toast,
  }
}
