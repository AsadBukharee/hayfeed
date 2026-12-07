import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fn";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/dashboard/DashboardShell";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Image } from "@/components/ui/image";
import { useAuth } from "@/lib/AuthContext";
import { dateLabel, PROVINCES } from "@/lib/format";
import { saveSellerProfile } from "@/lib/seller.functions";
import { db, uploadImage } from "@/api/client";

export const Route = createFileRoute("/_authed/profile")({
  head: () => ({ meta: [{ title: "My profile — hayfeed.pk" }] }),
  component: ProfilePage,
});

const EMPTY = {
  business_name: "",
  owner_name: "",
  phone: "",
  whatsapp: "",
  city: "",
  district: "",
  province: "Punjab",
  address: "",
  bio: "",
  profile_image: "",
  export_ready: false,
};

function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const save = useServerFn(saveSellerProfile);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile", user?.id],
    queryFn: async () => {
      const res = await db.entities.SellerProfile.filter({ user_id: user.id }, { limit: 1 });
      const items = Array.isArray(res) ? res : res?.items ?? [];
      return items[0] || null;
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        business_name: profile.business_name || "",
        owner_name: profile.owner_name || "",
        phone: profile.phone || "",
        whatsapp: profile.whatsapp || "",
        city: profile.city || "",
        district: profile.district || "",
        province: profile.province || "Punjab",
        address: profile.address || "",
        bio: profile.bio || "",
        profile_image: profile.profile_image || "",
        export_ready: !!profile.export_ready,
      });
    }
  }, [profile]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const { file_url } = await uploadImage(file);
    set("profile_image", file_url);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ data: { ...form, district: form.district || form.city } });
      toast.success(profile ? "Profile updated" : "Seller profile created — your 2-month trial has started");
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["seller-workspace"] });
    } catch (error) {
      toast.error(error?.message || "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      section="buyer"
      title={profile ? "Your farm profile" : "Set up your seller profile"}
      description={
        profile
          ? "Buyers see these details on your listings and seller page."
          : "Add your farm or business details to start listing fodder. New sellers get 2 months free."
      }
    >
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your profile…
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_0.5fr]">
          <form onSubmit={submit} className="rounded-2xl border border-border/70 bg-card p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-secondary">
                {form.profile_image ? (
                  <Image src={form.profile_image} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <Upload className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <label className="cursor-pointer text-sm font-medium text-primary hover:underline">
                Upload photo
                <input type="file" accept="image/*" className="hidden" onChange={upload} />
              </label>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="p-biz">Farm / business name</Label>
                <Input
                  id="p-biz"
                  value={form.business_name}
                  onChange={(e) => set("business_name", e.target.value)}
                  placeholder="e.g. Ravi Agri Farms"
                  required
                />
              </div>
              <div>
                <Label htmlFor="p-owner">Contact person</Label>
                <Input id="p-owner" value={form.owner_name} onChange={(e) => set("owner_name", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-phone">Mobile number</Label>
                <Input
                  id="p-phone"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+92 3XX XXXXXXX"
                  required
                />
              </div>
              <div>
                <Label htmlFor="p-wa">WhatsApp number</Label>
                <Input
                  id="p-wa"
                  value={form.whatsapp}
                  onChange={(e) => set("whatsapp", e.target.value)}
                  placeholder="Same as mobile if left blank"
                />
              </div>
              <div>
                <Label htmlFor="p-city">City / town</Label>
                <Input id="p-city" value={form.city} onChange={(e) => set("city", e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="p-district">District</Label>
                <Input id="p-district" value={form.district} onChange={(e) => set("district", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-province">Province</Label>
                <select
                  id="p-province"
                  value={form.province}
                  onChange={(e) => set("province", e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-address">Address / village</Label>
                <Input id="p-address" value={form.address} onChange={(e) => set("address", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-bio">About your farm</Label>
                <Textarea
                  id="p-bio"
                  rows={4}
                  value={form.bio}
                  onChange={(e) => set("bio", e.target.value)}
                  placeholder="What do you grow, how long have you been trading, what do you supply?"
                />
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={form.export_ready}
                onChange={(e) => set("export_ready", e.target.checked)}
                className="h-4 w-4 accent-[#2D4739]"
              />
              I can supply export volumes
            </label>

            <Button type="submit" disabled={busy} className="mt-5 rounded-full px-7">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {profile ? "Save changes" : "Create seller profile"}
            </Button>
          </form>

          <div className="space-y-4">
            <div className="rounded-2xl border border-border/70 bg-card p-5">
              <h2 className="font-heading text-xl">Account</h2>
              <p className="mt-2 text-sm font-medium">{user?.full_name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Role: {user?.role === "admin" ? "Administrator" : "Member"}
              </p>
            </div>

            {profile && (
              <div className="rounded-2xl border border-border/70 bg-card p-5">
                <h2 className="font-heading text-xl">Status</h2>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Verification</span>
                    <StatusBadge status={profile.verification_status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-medium capitalize">{profile.plan}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {profile.plan_status === "trial" ? "Trial ends" : "Plan ends"}
                    </span>
                    <span>
                      {dateLabel(
                        profile.plan_status === "trial"
                          ? profile.trial_ends_date
                          : profile.subscription_ends_date
                      )}
                    </span>
                  </div>
                </div>
                {profile.verification_status === "pending" && (
                  <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900">
                    Our team is reviewing your details. You will get the verified badge once approved.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}