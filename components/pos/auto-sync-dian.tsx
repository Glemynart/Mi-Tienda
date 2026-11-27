"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

export function AutoSyncDian() {
  const isSyncingRef = useRef(false)
  const isOnlineRef = useRef<boolean | null>(null)

  useEffect(() => {
    // 1. Escuchar eventos del backend (cuando el temporizador en background de Electron emite facturas)
    let cleanupIpcEmitidos: (() => void) | undefined
    if (typeof window !== "undefined" && (window as any).api?.factus?.onAutoEmitidos) {
      cleanupIpcEmitidos = (window as any).api.factus.onAutoEmitidos((data: any) => {
        if (data?.emitted > 0) {
          toast.success(
            `🌐 DIAN: Se emitieron automáticamente ${data.emitted} factura(s) pendiente(s) de hoy tras restablecer el internet.`,
            { id: "dian-auto-sync", duration: 7000 }
          )
          window.dispatchEvent(new CustomEvent("dian-ventas-actualizadas"))
        }
      })
    }

    // 2. Escuchar cambios de estado del comprobador de internet de Electron
    let cleanupIpcNetwork: (() => void) | undefined
    if (typeof window !== "undefined" && (window as any).api?.network?.onStatusChange) {
      cleanupIpcNetwork = (window as any).api.network.onStatusChange((data: { online: boolean }) => {
        const wasOffline = isOnlineRef.current === false
        isOnlineRef.current = data.online

        if (data.online && wasOffline) {
          toast.success(
            "🌐 ¡Conexión a internet restablecida! Comprobando y emitiendo facturas pendientes del día...",
            { id: "network-status", duration: 5000 }
          )
          ejecutarSync("reconeccion-backend")
        } else if (!data.online && wasOffline !== true) {
          toast.warning(
            "⚠️ Sin conexión a internet. Modo offline activado (las facturas de hoy se emitirán automáticamente al volver la red).",
            { id: "network-status", duration: 6000 }
          )
        }
      })
    }

    // 3. Función de sincronización para disparar
    const ejecutarSync = async (motivo = "timer") => {
      if (isSyncingRef.current) return
      if (typeof window === "undefined" || !(window as any).api?.factus?.autoEmitirPendientes) return

      isSyncingRef.current = true
      try {
        const res = await (window as any).api.factus.autoEmitirPendientes()
        if (res?.ok && res.emitted > 0) {
          toast.success(
            `🌐 Conexión activa: Se emitieron ${res.emitted} factura(s) de hoy a la DIAN automáticamente.`,
            { id: "dian-auto-sync", duration: 6000 }
          )
          window.dispatchEvent(new CustomEvent("dian-ventas-actualizadas"))
        }
      } catch (err) {
        console.warn(`[AutoSyncDian] (${motivo}) Verificación pausada:`, err)
      } finally {
        isSyncingRef.current = false
      }
    }

    // 4. Escuchar evento nativo de reconexión de red del navegador/SO
    const handleOnline = () => {
      console.log("[AutoSyncDian] Evento window.online detectado. Sincronizando pendientes...")
      setTimeout(() => {
        ejecutarSync("evento-online")
      }, 1500)
    }

    window.addEventListener("online", handleOnline)

    // 5. Verificación periódica cada 25 segundos
    const interval = setInterval(() => {
      ejecutarSync("intervalo-25s")
    }, 25000)

    // 6. Verificación inicial 3 segundos después de montar la vista
    const initialTimer = setTimeout(() => {
      ejecutarSync("inicio")
    }, 3000)

    return () => {
      window.removeEventListener("online", handleOnline)
      clearInterval(interval)
      clearTimeout(initialTimer)
      if (cleanupIpcEmitidos) cleanupIpcEmitidos()
      if (cleanupIpcNetwork) cleanupIpcNetwork()
    }
  }, [])

  return null
}
