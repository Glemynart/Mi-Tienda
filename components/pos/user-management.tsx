"use client"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { UserPlus, Trash2, Shield, Users } from "lucide-react"

interface UserData {
  id: number
  usuario: string
  rol: string
  creado_en?: string
  activo: number
  debe_cambiar_password: number
}

export function UserManagement() {
  const [users, setUsers] = useState<UserData[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [userToDelete, setUserToDelete] = useState<UserData | null>(null)
  const [newUser, setNewUser] = useState({ usuario: "", password: "", rol: "operator" })

  useEffect(() => { loadUsers() }, [])

  const loadUsers = async () => {
    try {
      const data = await (window as any).api.auth.getAllUsers()
      setUsers(data || [])
    } catch (err) {
      console.error("Error loading users:", err)
      toast.error("Error al cargar usuarios")
    }
  }

  const handleCreateUser = async () => {
    if (newUser.usuario.length < 4) {
      toast.error("El usuario debe tener al menos 4 caracteres")
      return
    }
    if (newUser.password.length < 8) {
      toast.error("La contrasena debe tener al menos 8 caracteres")
      return
    }

    try {
      const res = await (window as any).api.auth.createUser(newUser.usuario, newUser.password, newUser.rol)
      if (res.ok) {
        toast.success("Usuario creado exitosamente")
        setShowCreate(false)
        setNewUser({ usuario: "", password: "", rol: "operator" })
        loadUsers()
      } else {
        toast.error(res.error || "Error al crear usuario")
      }
    } catch (err) {
      toast.error("Error de conexion")
    }
  }

  const confirmDeleteUser = (user: UserData) => {
    setUserToDelete(user)
    setShowDelete(true)
  }

  const handleDeleteUser = async () => {
    if (!userToDelete) return
    try {
      const res = await (window as any).api.auth.deleteUser(userToDelete.id)
      if (res.ok) {
        toast.success(`Usuario "${userToDelete.usuario}" desactivado`)
        setShowDelete(false)
        setUserToDelete(null)
        loadUsers()
      } else {
        toast.error(res.error || "Error al desactivar usuario")
      }
    } catch (err) {
      toast.error("Error de conexion")
    }
  }

  const handleChangeRole = async (id: number, nuevoRol: string) => {
    try {
      const res = await (window as any).api.auth.updateUserRole(id, nuevoRol)
      if (res.ok) {
        toast.success("Rol actualizado")
        loadUsers()
      } else {
        toast.error(res.error || "Error al cambiar rol")
      }
    } catch (err) {
      toast.error("Error de conexion")
    }
  }

  const roleBadge = (rol: string) => {
    return rol === "admin"
      ? <Badge variant="default" className="bg-primary/20 text-primary border-primary/30">Administrador</Badge>
      : <Badge variant="secondary" className="bg-muted text-muted-foreground">Operador</Badge>
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Gestion de Usuarios
          </CardTitle>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <UserPlus className="mr-1 h-4 w-4" /> Nuevo Usuario
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No hay usuarios registrados
                  </TableCell>
                </TableRow>
              )}
              {users.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    {u.usuario}
                    {u.debe_cambiar_password === 1 && (
                      <Badge variant="outline" className="ml-2 text-xs border-warning/50 text-warning">
                        Pendiente cambio
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select value={u.rol} onValueChange={(v) => handleChangeRole(u.id, v)} disabled={u.id === 1}>
                      <SelectTrigger className="w-36 h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="operator">Operador</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {u.activo ? roleBadge(u.rol) : <Badge variant="destructive">Inactivo</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => confirmDeleteUser(u)}
                      disabled={u.id === 1}
                      title={u.id === 1 ? "No se puede desactivar el administrador principal" : "Desactivar usuario"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Informacion de Seguridad
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div className="flex items-start gap-2">
            <Shield className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
            <p>Las contrasenas se almacenan con cifrado bcrypt (12 rondas de salt).</p>
          </div>
          <div className="flex items-start gap-2">
            <Shield className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
            <p>La cuenta se bloquea temporalmente tras 5 intentos fallidos de inicio de sesion.</p>
          </div>
          <div className="flex items-start gap-2">
            <Shield className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
            <p>Los operadores solo pueden realizar ventas. Solo administradores pueden modificar inventario, configuracion y usuarios.</p>
          </div>
          <div className="flex items-start gap-2">
            <Shield className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
            <p>Los datos sensibles (credenciales DIAN, NIT, telefono) se almacenan cifrados en la base de datos.</p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Usuario</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="new-username">Usuario</Label>
              <Input
                id="new-username"
                placeholder="Minimo 4 caracteres"
                value={newUser.usuario}
                onChange={(e) => setNewUser({ ...newUser, usuario: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Contrasena</Label>
              <Input
                id="new-password"
                type="password"
                placeholder="Minimo 8 caracteres"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-role">Rol</Label>
              <Select value={newUser.rol} onValueChange={(v) => setNewUser({ ...newUser, rol: v })}>
                <SelectTrigger id="new-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="operator">Operador (solo ventas)</SelectItem>
                  <SelectItem value="admin">Administrador (acceso total)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancelar</Button>
            <Button onClick={handleCreateUser}>Crear Usuario</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desactivar Usuario</AlertDialogTitle>
            <AlertDialogDescription>
              Esta seguro que desea desactivar al usuario "{userToDelete?.usuario}"?
              El usuario no podra iniciar sesion hasta que sea reactivado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Desactivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
