"use client"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Users,
  Phone,
  Mail,
  UserCheck,
  UserX,
} from "lucide-react"

export function Clientes() {
  const [clientes, setClientes] = useState<any[]>([])
  const [busqueda, setBusqueda] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [clienteEditar, setClienteEditar] = useState<any | null>(null)
  
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [idToDelete, setIdToDelete] = useState<string | null>(null)

  const estadoInicial = {
    nombre: "",
    identificacion: "",
    tipo_documento: "",
    email: "",
    telefono: "",
    direccion: "",
    ciudad: "",
    notas: "",
    estado: 1,
  }
  
  const [nuevoCliente, setNuevoCliente] = useState(estadoInicial)
  const [buscandoNit, setBuscandoNit] = useState(false)

  const buscarPorNitEnModal = async () => {
    const nit = nuevoCliente.identificacion.trim()
    if (!nit) {
      toast.error("Digita un número de identificación para buscar")
      return
    }

    setBuscandoNit(true)
    try {
      if (typeof window !== "undefined" && (window as any).api) {
        // 1. Buscar localmente primero
        const localCli = await (window as any).api.clientes.getByIdentificacion(nit)
        if (localCli) {
          setNuevoCliente({
            nombre: localCli.nombre || "",
            identificacion: localCli.identificacion || "",
            tipo_documento: localCli.tipo_documento || "",
            email: localCli.email || "",
            telefono: localCli.telefono || "",
            direccion: localCli.direccion || "",
            ciudad: localCli.ciudad || "",
            notas: localCli.notas || "",
            estado: localCli.estado !== undefined ? localCli.estado : 1,
          })
          toast.success("Cliente encontrado en la base de datos local")
          setBuscandoNit(false)
          return
        }

        // 2. Si no está local, buscar en Factus API
        if ((window as any).api.factus?.buscarCliente) {
          const res = await (window as any).api.factus.buscarCliente(nit)
          if (res.ok && res.cliente) {
            const fc = res.cliente
            setNuevoCliente({
              ...nuevoCliente,
              nombre: fc.names || fc.company || fc.nombre || "",
              email: fc.email || "",
              telefono: fc.phone || fc.telefono || "",
              direccion: fc.address || fc.direccion || "",
            })
            toast.success("Cliente encontrado en Factus y campos autocompletados")
          } else {
            toast.info("No se encontró el NIT en Factus. Completa los datos manualmente.")
          }
        } else {
          toast.info("NIT no registrado localmente. Completa los datos manualmente.")
        }
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Error al buscar el NIT: " + err.message)
    } finally {
      setBuscandoNit(false)
    }
  }

  useEffect(() => {
    loadClientes()
  }, [])

  const loadClientes = async () => {
    try {
      if (typeof window !== "undefined" && (window as any).api) {
        const data = await (window as any).api.clientes.getAll()
        setClientes(data || [])
      }
    } catch (err) {
      console.error(err)
    }
  }

  const clientesFiltrados = clientes.filter(
    (c) =>
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (c.identificacion || "").includes(busqueda) ||
      (c.email || "").toLowerCase().includes(busqueda.toLowerCase())
  )

  const guardarCliente = async () => {
    if (!nuevoCliente.nombre.trim()) {
      toast.error("El nombre es requerido")
      return
    }
    if (!nuevoCliente.identificacion.trim()) {
      toast.error("El número de identificación es requerido")
      return
    }
    if (!nuevoCliente.tipo_documento) {
      toast.error("El tipo de documento es requerido")
      return
    }
    if (!nuevoCliente.email.trim()) {
      toast.error("El correo electrónico es requerido para la facturación electrónica")
      return
    }
    
    // Validar formato de correo básico
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(nuevoCliente.email.trim())) {
      toast.error("Por favor ingresa un correo electrónico válido")
      return
    }

    const cli = {
      id: clienteEditar?.id,
      ...nuevoCliente,
      nombre: nuevoCliente.nombre.trim(),
      identificacion: nuevoCliente.identificacion.trim(),
      email: nuevoCliente.email.trim(),
    }

    try {
      if (typeof window !== "undefined" && (window as any).api) {
        await (window as any).api.clientes.save(cli)
        toast.success(clienteEditar ? "Cliente actualizado correctamente" : "Cliente creado correctamente")
        loadClientes()
        cerrarModal()
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Error al guardar el cliente (puede que la identificación ya esté registrada)")
    }
  }

  const editarCliente = (cliente: any) => {
    setClienteEditar(cliente)
    setNuevoCliente({
      nombre: cliente.nombre || "",
      identificacion: cliente.identificacion || "",
      tipo_documento: cliente.tipo_documento || "",
      email: cliente.email || "",
      telefono: cliente.telefono || "",
      direccion: cliente.direccion || "",
      ciudad: cliente.ciudad || "",
      notas: cliente.notas || "",
      estado: cliente.estado !== undefined ? cliente.estado : 1,
    })
    setShowModal(true)
  }

  const eliminarCliente = async () => {
    if (!idToDelete) return;
    try {
      if (typeof window !== "undefined" && (window as any).api) {
        await (window as any).api.clientes.delete(idToDelete)
        toast.success("Cliente eliminado correctamente")
        loadClientes()
        setIsDeleteDialogOpen(false)
        setIdToDelete(null)
      }
    } catch (err) {
      console.error(err)
      toast.error("Error al eliminar el cliente")
    }
  }

  const confirmarEliminar = (id: string) => {
    setIdToDelete(id)
    setIsDeleteDialogOpen(true)
  }

  const cerrarModal = () => {
    setShowModal(false)
    setClienteEditar(null)
    setNuevoCliente(estadoInicial)
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-background/40 backdrop-blur-xl border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-4 relative z-10">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-emerald-500/5 flex items-center justify-center shadow-inner border border-emerald-500/20 group-hover:scale-110 transition-transform duration-300">
              <Users className="h-7 w-7 text-emerald-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground/80 mb-1">Total Clientes</p>
              <p className="text-3xl font-black tracking-tight text-foreground">{clientes.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-background/40 backdrop-blur-xl border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-4 relative z-10">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500/30 to-blue-500/5 flex items-center justify-center shadow-inner border border-blue-500/20 group-hover:scale-110 transition-transform duration-300">
              <UserCheck className="h-7 w-7 text-blue-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground/80 mb-1">Activos</p>
              <p className="text-3xl font-black tracking-tight text-foreground">
                {clientes.filter((c) => c.estado === 1).length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-background/40 backdrop-blur-xl border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardContent className="p-6 flex items-center gap-4 relative z-10">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-rose-500/30 to-rose-500/5 flex items-center justify-center shadow-inner border border-rose-500/20 group-hover:scale-110 transition-transform duration-300">
              <UserX className="h-7 w-7 text-rose-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground/80 mb-1">Inactivos</p>
              <p className="text-3xl font-black tracking-tight text-foreground">
                {clientes.filter((c) => c.estado === 0).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-background/30 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-sm">
        <div className="relative flex-1 max-w-md group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
          <Input
            placeholder="Buscar cliente por nombre, documento o correo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-10 bg-background/50 border-white/10 hover:border-primary/50 transition-colors focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <Button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-primary-foreground shadow-lg hover:shadow-primary/25 transition-all hover:-translate-y-0.5">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Cliente
        </Button>
      </div>

      {/* Table */}
      <Card className="bg-background/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-2xl">
        <CardHeader className="bg-background/20 border-b border-white/5 pb-4">
          <CardTitle className="text-foreground text-xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Directorio de Clientes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30 backdrop-blur-sm">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground font-semibold py-4 pl-6">Cliente</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Identificación</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Correo (Envío de Factura)</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Teléfono</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Estado</TableHead>
                <TableHead className="text-muted-foreground font-semibold pr-6">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientesFiltrados.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No se encontraron clientes. ¡Registra uno nuevo!
                  </TableCell>
                </TableRow>
              ) : (
                clientesFiltrados.map((cliente) => (
                  <TableRow key={cliente.id} className="border-white/5 hover:bg-white/5 transition-colors duration-200 group">
                    <TableCell className="pl-6">
                      <div>
                        <p className="font-bold text-foreground group-hover:text-primary transition-colors">{cliente.nombre}</p>
                        <p className="text-xs text-muted-foreground">{cliente.direccion || "Sin dirección"}</p>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-foreground font-medium">
                      <Badge variant="outline" className="mr-2 font-sans font-normal border-white/10 bg-background/50">
                        {cliente.tipo_documento}
                      </Badge>
                      {cliente.identificacion}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2 text-foreground font-medium">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        {cliente.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2 text-foreground font-medium">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        {cliente.telefono || "Sin teléfono"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={cliente.estado === 1 ? "default" : "secondary"}
                        className={cliente.estado === 1 ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 shadow-none border-0 font-bold" : "bg-muted/50 text-muted-foreground shadow-none border-0"}
                      >
                        {cliente.estado === 1 ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6">
                      <div className="flex gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 hover:bg-primary/10 hover:text-primary transition-colors"
                          onClick={() => editarCliente(cliente)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:scale-110 transition-all"
                          onClick={() => confirmarEliminar(cliente.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Confirmar Eliminar */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">¿Eliminar cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El cliente será marcado como eliminado en el directorio.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setIsDeleteDialogOpen(false); setIdToDelete(null) }}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={eliminarCliente}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal Nuevo/Editar Cliente */}
      <Dialog open={showModal} onOpenChange={cerrarModal}>
        <DialogContent className="sm:max-w-lg bg-card">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {clienteEditar ? "Editar Cliente" : "Nuevo Cliente"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-foreground">Nombre / Razón Social <span className="text-rose-500">*</span></Label>
              <Input
                value={nuevoCliente.nombre}
                onChange={(e) =>
                  setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })
                }
                placeholder="Nombre completo o razón social de la empresa"
                className="bg-secondary"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2 col-span-1">
                <Label className="text-foreground">Documento <span className="text-rose-500">*</span></Label>
                <Select
                  value={nuevoCliente.tipo_documento}
                  onValueChange={(val) =>
                    setNuevoCliente({ ...nuevoCliente, tipo_documento: val })
                  }
                >
                  <SelectTrigger className="bg-secondary h-10 mt-1">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CC">CC (Cédula)</SelectItem>
                    <SelectItem value="NIT">NIT</SelectItem>
                    <SelectItem value="CE">CE (Extranjería)</SelectItem>
                    <SelectItem value="PP">Pasaporte</SelectItem>
                    <SelectItem value="TE">T. Extranjera</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2 col-span-2">
                <Label className="text-foreground">Número de Identificación <span className="text-rose-500">*</span></Label>
                <div className="flex gap-2">
                  <Input
                    value={nuevoCliente.identificacion}
                    onChange={(e) =>
                      setNuevoCliente({ ...nuevoCliente, identificacion: e.target.value })
                    }
                    placeholder="Número o NIT sin guiones"
                    className="bg-secondary"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={buscarPorNitEnModal}
                    disabled={buscandoNit}
                  >
                    {buscandoNit ? "Buscando..." : "Buscar"}
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-foreground">Email (Facturación Electrónica) <span className="text-rose-500">*</span></Label>
                <Input
                  type="email"
                  value={nuevoCliente.email}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, email: e.target.value })
                  }
                  placeholder="cliente@correo.com"
                  className="bg-secondary"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-foreground">Teléfono</Label>
                <Input
                  value={nuevoCliente.telefono}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })
                  }
                  placeholder="Número telefónico"
                  className="bg-secondary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-foreground">Dirección</Label>
                <Input
                  value={nuevoCliente.direccion}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, direccion: e.target.value })
                  }
                  placeholder="Dirección del domicilio / fiscal"
                  className="bg-secondary"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-foreground">Ciudad / Municipio</Label>
                <Input
                  value={nuevoCliente.ciudad || ""}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, ciudad: e.target.value })
                  }
                  placeholder="Ciudad o municipio"
                  className="bg-secondary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-foreground">Notas / Observaciones</Label>
                <Textarea
                  value={nuevoCliente.notas}
                  onChange={(e) =>
                    setNuevoCliente({ ...nuevoCliente, notas: e.target.value })
                  }
                  placeholder="Observación sobre el cliente"
                  className="bg-secondary resize-none"
                  rows={2}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-foreground">Estado</Label>
                <Select
                  value={nuevoCliente.estado?.toString()}
                  onValueChange={(val) =>
                    setNuevoCliente({ ...nuevoCliente, estado: parseInt(val, 10) })
                  }
                >
                  <SelectTrigger className="bg-secondary h-10 mt-1">
                    <SelectValue placeholder="Seleccionar estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Activo</SelectItem>
                    <SelectItem value="0">Inactivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={cerrarModal}>
              Cancelar
            </Button>
            <Button onClick={guardarCliente}>Guardar Cliente</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
