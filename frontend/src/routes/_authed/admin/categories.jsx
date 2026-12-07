import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import AdminOnly from "@/components/admin/AdminOnly";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { db } from "@/api/client";

export const Route = createFileRoute("/_authed/admin/categories")({
  head: () => ({ meta: [{ title: "Categories — Admin" }] }),
  component: AdminCategories,
});

const BLANK = { name: "", name_urdu: "", slug: "", description: "", image: "", sort_order: 0, active: true };

function AdminCategories() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const res = await db.entities.Category.list({ sort: "sort_order", limit: 50 });
      return Array.isArray(res) ? res : res?.items ?? [];
    },
  });

  const open = (cat) => {
    setEditing(cat || "new");
    setForm(
      cat
        ? {
            name: cat.name || "",
            name_urdu: cat.name_urdu || "",
            slug: cat.slug || "",
            description: cat.description || "",
            image: cat.image || "",
            sort_order: cat.sort_order || 0,
            active: cat.active !== false,
          }
        : BLANK
    );
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        sort_order: Number(form.sort_order) || 0,
      };
      if (editing === "new") await db.entities.Category.create(payload);
      else await db.entities.Category.update(editing.id, payload);
      toast.success("Category saved");
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (error) {
      toast.error(error?.message || "Could not save the category.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}"? Listings keep their category label.`)) return;
    try {
      await db.entities.Category.delete(cat.id);
      toast.success("Category deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (error) {
      toast.error(error?.message || "Could not delete the category.");
    }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <AdminOnly>
      <DashboardShell
        section="admin"
        title="Categories"
        description="What the marketplace trades — add, rename or retire a product line."
        actions={
          <Button className="rounded-full" onClick={() => open(null)}>
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={2} /> Add category
          </Button>
        }
      >
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading categories…
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/70">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Slug</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {(categories || []).map((c) => (
                  <tr key={c.id} className="border-t border-border/60 bg-card">
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      {c.name_urdu && (
                        <p className="text-xs text-muted-foreground" dir="rtl">
                          {c.name_urdu}
                        </p>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{c.slug}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.active === false ? "Hidden" : "Live"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" onClick={() => open(c)} aria-label="Edit">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => remove(c)} aria-label="Delete">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Dialog open={!!editing} onOpenChange={(v) => setEditing(v ? editing : null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl">
                {editing === "new" ? "New category" : "Edit category"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={save} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="cat-name">Name</Label>
                  <Input id="cat-name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
                </div>
                <div>
                  <Label htmlFor="cat-urdu">Urdu name</Label>
                  <Input id="cat-urdu" value={form.name_urdu} onChange={(e) => set("name_urdu", e.target.value)} dir="rtl" />
                </div>
                <div>
                  <Label htmlFor="cat-slug">Slug</Label>
                  <Input id="cat-slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from name" />
                </div>
                <div>
                  <Label htmlFor="cat-order">Sort order</Label>
                  <Input id="cat-order" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} inputMode="numeric" />
                </div>
              </div>
              <div>
                <Label htmlFor="cat-image">Image URL</Label>
                <Input id="cat-image" value={form.image} onChange={(e) => set("image", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea id="cat-desc" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => set("active", e.target.checked)}
                  className="h-4 w-4 accent-[#2D4739]"
                />
                Show this category on the site
              </label>
              <Button type="submit" disabled={busy} className="w-full rounded-full">
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save category
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </AdminOnly>
  );
}