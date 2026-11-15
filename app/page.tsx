"use client"

import { useState } from "react"
import { SidebarNav } from "@/components/pos/sidebar-nav"
import { Vender } from "@/components/pos/vender"
import { Inventario } from "@/components/pos/inventario"
import { Proveedores } from "@/components/pos/proveedores"
import { Clientes } from "@/components/pos/clientes"
import { Historial } from "@/components/pos/historial"
import { Dashboard } from "@/components/pos/dashboard"
import { Configuracion } from "@/components/pos/configuracion"
import { CierreCaja } from "@/components/pos/cierre-caja"
import { LoginScreen } from "@/components/pos/login-screen"
import { AutoSyncDian } from "@/components/pos/auto-sync-dian"

const sectionTitles: Record<string, string> = {
  vender: "Caja Registradora",
  caja: "Módulo de Caja y Turnos",
  inventario: "Gestion de Inventario",
  proveedores: "Proveedores",
  clientes: "Directorio de Clientes",
  historial: "Historial de Ventas",
  dashboard: "Dashboard de Metricas",
  configuracion: "Configuracion del Sistema",
}

export default function POSPage() {
  const [activeSection, setActiveSection] = useState("vender")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={(userData) => {
      setUser(userData)
      setIsAuthenticated(true)
    }} />
  }

  const renderSection = () => {
    switch (activeSection) {
      case "vender":
        return <Vender />
      case "caja":
        return <CierreCaja />
      case "inventario":
        return <Inventario />
      case "proveedores":
        return <Proveedores />
      case "clientes":
        return <Clientes />
      case "historial":
        return <Historial />
      case "dashboard":
        return <Dashboard />
      case "configuracion":
        return <Configuracion />
      default:
        return <Vender />
    }
  }

  return (
    <div className="h-screen flex bg-background text-foreground transition-colors duration-500 overflow-hidden">
      <AutoSyncDian />
      <SidebarNav activeSection={activeSection} onSectionChange={setActiveSection} />
      
      <main className="flex-1 flex flex-col pl-64 transition-all duration-300 h-screen overflow-hidden">
        <div className="flex flex-col h-full p-4 sm:p-6 lg:p-8 w-full max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Header */}
          <header className="mb-4 lg:mb-6 shrink-0">
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-gradient mb-1 lg:mb-2">
              {sectionTitles[activeSection]}
            </h1>
            <p className="text-muted-foreground text-sm lg:text-base">
              {activeSection === "vender" && "Agrega productos y procesa ventas rápidamente."}
              {activeSection === "caja" && "Controla la apertura, ingresos/egresos y cierre de tu cajón."}
              {activeSection === "inventario" && "Administra tus productos, precios e impuestos."}
              {activeSection === "proveedores" && "Gestiona tu directorio de proveedores."}
              {activeSection === "clientes" && "Gestiona tus clientes y correos para facturación electrónica."}
              {activeSection === "historial" && "Consulta y exporta tus transacciones."}
              {activeSection === "dashboard" && "Visualiza el rendimiento de tu negocio."}
              {activeSection === "configuracion" && "Ajusta los parámetros de tu sistema POS."}
            </p>
          </header>

          {/* Content Wrapper */}
          <div className="glass-panel flex-1 p-4 sm:p-6 relative overflow-hidden">
            <div className="absolute inset-0 p-4 sm:p-6 overflow-y-auto overflow-x-hidden">
              {renderSection()}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
