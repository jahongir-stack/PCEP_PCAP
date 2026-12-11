"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, Shield, UserCheck, UserX, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { formatDateTime } from "@/lib/utils";

interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  _count: { examSessions: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    const res = await fetch(`/api/admin/users${q}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function updateUser(id: string, patch: { role?: "USER" | "ADMIN"; isActive?: boolean }) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "Failed to update user.");
      return;
    }
    loadUsers();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Users Management</h1>
            <p className="text-sm text-gray-400">
              Manage registered accounts, administrator permissions, and access status.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search username or email..."
              className="w-full rounded-xl border border-white/10 bg-[#111827] py-2 pl-9 pr-3 text-sm text-white focus:border-[#3776AB] focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111827] overflow-hidden">
          {loading ? (
            <div className="py-16 flex justify-center text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading users...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase text-gray-400">
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Exams</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-white">{u.username}</div>
                        <div className="text-xs text-gray-400">{u.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                            u.role === "ADMIN"
                              ? "bg-[#FFD43B]/15 text-[#FFD43B]"
                              : "bg-white/10 text-gray-300"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`text-xs font-semibold ${
                            u.isActive ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          {u.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-300">
                        {u._count.examSessions}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-400">
                        {formatDateTime(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() =>
                            updateUser(u.id, { role: u.role === "ADMIN" ? "USER" : "ADMIN" })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-300 hover:bg-white/5"
                        >
                          <Shield className="h-3.5 w-3.5 text-[#60A5FA]" />
                          {u.role === "ADMIN" ? "Set User" : "Make Admin"}
                        </button>
                        <button
                          onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-300 hover:bg-white/5"
                        >
                          {u.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5 text-red-400" />
                              Disable
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                              Enable
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
