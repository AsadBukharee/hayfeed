import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Mail, Search, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dateLabel } from "@/lib/format";
import { adminInviteUser, setUserRole } from "@/lib/admin.functions";
import { useServerFn } from "@/lib/server-fn";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/users")({
  head: () => ({ meta: [{ title: "Users — Admin" }] }),
  component: AdminUsers,
});

const items = (res) => (Array.isArray(res) ? res : res?.items ?? []);

function AdminUsers() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [invite, setInvite] = useState({ email: "", role: "user" });
  const [inviting, setInviting] = useState(false);

  const inviteFn = useServerFn(adminInviteUser);
  const setRoleFn = useServerFn(setUserRole);

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await db.entities.User.list({ sort: "-created_date", limit: 300 });
      return items(res);
    },
  });

  const setRole = async (id, role) => {
    setBusyId(id);
    try {
      await setRoleFn({ data: { userId: id, role } });
      toast.success(`Role set to ${role}`);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (error) {
      toast.error(error?.message || "Could not update the role.");
    } finally {
      setBusyId(null);
    }
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    setInviting(true);
    try {
      await inviteFn({ data: { email: invite.email.trim(), role: invite.role } });
      toast.success(`Invite sent to ${invite.email}`);
      setInvite({ email: "", role: "user" });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (error) {
      toast.error(error?.message || "Could not send the invite.");
    } finally {
      setInviting(false);
    }
  };

  const list = users || [];
  const filtered = q.trim()
    ? list.filter(
        (u) =>
          (u.full_name || "").toLowerCase().includes(q.toLowerCase()) ||
          (u.email || "").toLowerCase().includes(q.toLowerCase())
      )
    : list;

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="User management"
        description="Every registered account. Promote trusted people to admin, or invite new users."
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or email"
                className="pl-9"
              />
            </div>

            {isLoading ? (
              <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {!filtered.length ? (
                  <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
                    No users match.
                  </p>
                ) : (
                  filtered.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-4"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                        <Mail className="h-4 w-4" strokeWidth={1.7} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{u.full_name || "Unnamed user"}</p>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                        <p className="text-[11px] text-muted-foreground">Joined {dateLabel(u.created_date)}</p>
                      </div>
                      <select
                        value={u.role}
                        disabled={busyId === u.id}
                        onChange={(e) => setRole(u.id, e.target.value)}
                        className="h-9 rounded-full border border-input bg-background px-3 text-xs"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                      {u.role === "admin" && (
                        <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={2} />
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" strokeWidth={1.7} />
              <h2 className="font-heading text-xl">Invite a user</h2>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              They'll get an email to join hayfeed.pk with the role you choose.
            </p>
            <form onSubmit={sendInvite} className="mt-4 space-y-3">
              <div>
                <Label htmlFor="inv-email">Email</Label>
                <Input
                  id="inv-email"
                  type="email"
                  required
                  value={invite.email}
                  onChange={(e) => setInvite((s) => ({ ...s, email: e.target.value }))}
                  placeholder="name@example.com"
                />
              </div>
              <div>
                <Label htmlFor="inv-role">Role</Label>
                <select
                  id="inv-role"
                  value={invite.role}
                  onChange={(e) => setInvite((s) => ({ ...s, role: e.target.value }))}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin (superadmin)</option>
                </select>
              </div>
              <Button type="submit" className="w-full rounded-full" disabled={inviting}>
                {inviting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Send invite
              </Button>
            </form>
          </aside>
        </div>
      </DashboardShell>
    </AdminOnly>
  );
}