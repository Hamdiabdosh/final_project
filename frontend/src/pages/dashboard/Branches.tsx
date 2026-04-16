"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2, Edit2, MapPin, Phone, Plus, Search, Trash2 } from "lucide-react"
import ModalPortal from "@/components/modal-portal"

type BranchStatus = "active" | "inactive"

interface Branch {
  branch_id: number
  name: string
  location: string | null
  phone: string | null
  status: BranchStatus
  created_at: string
  updated_at: string
}

interface BranchFormState {
  name: string
  location: string
  phone: string
  status: BranchStatus
}

const initialForm: BranchFormState = {
  name: "",
  location: "",
  phone: "",
  status: "active",
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBranchId, setEditingBranchId] = useState<number | null>(null)
  const [form, setForm] = useState<BranchFormState>(initialForm)

  const token = localStorage.getItem("token")

  const parseApiResponse = async (response: Response) => {
    const raw = await response.text()
    try {
      return raw ? JSON.parse(raw) : {}
    } catch {
      throw new Error(`API returned non-JSON response (status ${response.status})`)
    }
  }

  const fetchBranches = async () => {
    try {
      setLoading(true)
      setError("")
      const response = await fetch("http://localhost:5000/api/branches", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const result = await parseApiResponse(response)
      if (!response.ok) throw new Error(result.message || "Failed to load branches")

      setBranches(result.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load branches")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBranches()
  }, [])

  const filteredBranches = useMemo(() => {
    if (!searchTerm.trim()) return branches
    const q = searchTerm.toLowerCase()
    return branches.filter((branch) =>
      `${branch.name} ${branch.location || ""} ${branch.phone || ""}`.toLowerCase().includes(q)
    )
  }, [branches, searchTerm])

  const openAddModal = () => {
    setEditingBranchId(null)
    setForm(initialForm)
    setError("")
    setIsModalOpen(true)
  }

  const openEditModal = (branch: Branch) => {
    setEditingBranchId(branch.branch_id)
    setForm({
      name: branch.name || "",
      location: branch.location || "",
      phone: branch.phone || "",
      status: branch.status,
    })
    setError("")
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingBranchId(null)
    setForm(initialForm)
  }

  const saveBranch = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      setError("")

      const isEdit = editingBranchId !== null
      const url = isEdit
        ? `http://localhost:5000/api/branches/${editingBranchId}`
        : "http://localhost:5000/api/branches"
      const method = isEdit ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name,
          location: form.location || null,
          phone: form.phone || null,
          status: form.status,
        }),
      })

      const result = await parseApiResponse(response)
      if (!response.ok) throw new Error(result.message || "Failed to save branch")

      await fetchBranches()
      closeModal()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save branch")
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (branchId: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/branches/${branchId}/toggle-status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      })

      const result = await parseApiResponse(response)
      if (!response.ok) throw new Error(result.message || "Failed to update branch status")

      await fetchBranches()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update branch status")
    }
  }

  const deleteBranch = async (branchId: number) => {
    const confirmed = window.confirm("Delete this branch? This action cannot be undone.")
    if (!confirmed) return

    try {
      const response = await fetch(`http://localhost:5000/api/branches/${branchId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      const result = await parseApiResponse(response)
      if (!response.ok) throw new Error(result.message || "Failed to delete branch")

      await fetchBranches()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete branch")
    }
  }

  return (
    <div className="branches-page space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Branch Management</h1>
          <p className="text-slate-600 dark:text-slate-400 text-lg">Manage branches used by users and operations.</p>
        </div>
        <button
          onClick={openAddModal}
          className="sales-cta px-6 py-3 bg-blue-600 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl hover:bg-blue-700 transition-all duration-300 flex items-center gap-2"
        >
          <Plus size={18} />
          New Branch
        </button>
      </div>

      <div className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-3xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, location, or phone"
            className="sales-input w-full pl-12 pr-4 py-3 bg-slate-900/70 border border-blue-300/20 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all duration-200 placeholder:text-slate-400"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="sales-surface overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="sales-thead bg-slate-800/65">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-100">Branch</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-100">Location</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-100">Phone</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-100">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-100">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    Loading branches...
                  </td>
                </tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No branches found.
                  </td>
                </tr>
              ) : (
                filteredBranches.map((branch) => (
                  <tr key={branch.branch_id} className="border-t border-blue-300/15 hover:bg-slate-800/45">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-slate-500 dark:text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{branch.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">ID: {branch.branch_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} className="text-slate-500 dark:text-slate-400" />
                        {branch.location || "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1">
                        <Phone size={14} className="text-slate-500 dark:text-slate-400" />
                        {branch.phone || "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleStatus(branch.branch_id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          branch.status === "active"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-700/70 dark:text-slate-100"
                        }`}
                      >
                        {branch.status}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(branch)}
                          className="rounded-lg border border-blue-300/30 p-2 text-slate-300 hover:bg-slate-700/60"
                          title="Edit branch"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => deleteBranch(branch.branch_id)}
                          className="rounded-lg border border-red-400/35 p-2 text-red-300 hover:bg-red-500/10"
                          title="Delete branch"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/50 p-4">
          <div className="branches-surface w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl dark:border-blue-400/20 dark:bg-gradient-to-br dark:from-slate-900/80 dark:via-blue-950/75 dark:to-slate-900/80 dark:text-slate-100 dark:shadow-[0_18px_40px_rgba(2,6,23,0.35)] dark:hover:shadow-[0_22px_46px_rgba(2,6,23,0.42)] dark:backdrop-blur-xl">
            <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
              {editingBranchId ? "Edit Branch" : "Add New Branch"}
            </h2>
            <form onSubmit={saveBranch} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-100">Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/25 dark:border-blue-300/20 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-blue-300/60 dark:focus:ring-blue-400/35"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-100">Location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/25 dark:border-blue-300/20 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-blue-300/60 dark:focus:ring-blue-400/35"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-100">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/25 dark:border-blue-300/20 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-blue-300/60 dark:focus:ring-blue-400/35"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-100">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as BranchStatus }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/25 dark:border-blue-300/20 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-blue-300/60 dark:focus:ring-blue-400/35"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-blue-300/20 dark:text-slate-300 dark:hover:bg-slate-700/60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="branches-cta rounded-xl bg-blue-500/85 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingBranchId ? "Update Branch" : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}
