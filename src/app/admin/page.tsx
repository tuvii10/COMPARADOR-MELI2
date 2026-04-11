"use client";

import { useState, useEffect, useCallback } from "react";
import type { UserPublic } from "@/lib/auth/types";

type FormMode = "create" | "edit" | null;

export default function AdminPage() {
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>(null);
  const [editing, setEditing] = useState<UserPublic | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "operator" as "admin" | "operator" });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/app-auth/users");
      setUsers(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const notify = (msg: string, isError = false) => {
    if (isError) { setError(msg); setSuccess(null); }
    else { setSuccess(msg); setError(null); }
    setTimeout(() => { setError(null); setSuccess(null); }, 4000);
  };

  const openCreate = () => {
    setForm({ name: "", email: "", password: "", role: "operator" });
    setEditing(null);
    setMode("create");
  };

  const openEdit = (user: UserPublic) => {
    setForm({ name: user.name, email: user.email, password: "", role: user.role });
    setEditing(user);
    setMode("edit");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === "create") {
        const res = await fetch("/api/app-auth/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) return notify(data.error, true);
        notify("Usuario creado correctamente");
      } else if (mode === "edit" && editing) {
        const body: Record<string, string> = { name: form.name, email: form.email, role: form.role };
        if (form.password) body.password = form.password;
        const res = await fetch(`/api/app-auth/users/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) return notify(data.error, true);
        notify("Usuario actualizado correctamente");
      }
      setMode(null);
      fetchUsers();
    } catch {
      notify("Error de conexión", true);
    }
  };

  const handleToggleActive = async (user: UserPublic) => {
    try {
      const res = await fetch(`/api/app-auth/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !user.active }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error, true);
      notify(user.active ? "Usuario desactivado" : "Usuario activado");
      fetchUsers();
    } catch {
      notify("Error de conexión", true);
    }
  };

  const handleDelete = async (user: UserPublic) => {
    if (!confirm(`¿Eliminar a ${user.name}? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await fetch(`/api/app-auth/users/${user.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) return notify(data.error, true);
      notify("Usuario eliminado");
      fetchUsers();
    } catch {
      notify("Error de conexión", true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Administración de usuarios</h1>
          <p className="text-sm text-gray-500 mt-1">Creá, editá y administrá el acceso al sistema</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-meli-blue text-white
                     text-sm font-semibold hover:bg-blue-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo usuario
        </button>
      </div>

      {/* Notificaciones */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700">{success}</div>
      )}

      {/* Modal de formulario */}
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              {mode === "create" ? "Nuevo usuario" : `Editar: ${editing?.name}`}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre</label>
                <input
                  type="text" required value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-meli-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                <input
                  type="email" required value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-meli-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Contraseña {mode === "edit" && <span className="font-normal text-gray-400">(dejá vacío para no cambiar)</span>}
                </label>
                <input
                  type="password" required={mode === "create"} value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder={mode === "edit" ? "••••••••" : ""}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-meli-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Rol</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as "admin" | "operator" }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-meli-blue"
                >
                  <option value="operator">Operador</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-meli-blue text-white font-semibold rounded-lg py-2 text-sm hover:bg-blue-600 transition-colors"
                >
                  {mode === "create" ? "Crear usuario" : "Guardar cambios"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode(null)}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold rounded-lg py-2 text-sm hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabla de usuarios */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400 text-sm">Cargando usuarios...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">Nombre</th>
                <th className="table-th">Email</th>
                <th className="table-th">Rol</th>
                <th className="table-th">Estado</th>
                <th className="table-th">Creado</th>
                <th className="table-th">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-td font-medium text-gray-900">{user.name}</td>
                  <td className="table-td text-gray-500 text-sm">{user.email}</td>
                  <td className="table-td">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ring-1 ${
                      user.role === "admin"
                        ? "bg-purple-50 text-purple-700 ring-purple-200"
                        : "bg-blue-50 text-blue-700 ring-blue-200"
                    }`}>
                      {user.role === "admin" ? "Administrador" : "Operador"}
                    </span>
                  </td>
                  <td className="table-td">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ring-1 ${
                      user.active
                        ? "bg-green-50 text-green-700 ring-green-200"
                        : "bg-gray-100 text-gray-500 ring-gray-200"
                    }`}>
                      {user.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="table-td text-xs text-gray-400">
                    {new Date(user.createdAt).toLocaleDateString("es-AR")}
                  </td>
                  <td className="table-td">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(user)}
                        className="text-xs text-meli-blue hover:underline font-medium"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleToggleActive(user)}
                        className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                      >
                        {user.active ? "Desactivar" : "Activar"}
                      </button>
                      <button
                        onClick={() => handleDelete(user)}
                        className="text-xs text-red-400 hover:text-red-600 font-medium"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
