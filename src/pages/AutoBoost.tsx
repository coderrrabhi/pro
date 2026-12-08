import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Eye, Heart, MessageCircle, Bookmark, Share2, Repeat2, Loader2, Save, Zap, Timer, Instagram, CheckCircle2, MousePointerClick, Settings2, Music2 } from "lucide-react";
import { Link } from "react-router-dom";
import { PageMeta } from "@/components/seo/PageMeta";
import logo from "@/assets/logo.png";
import { InstagramAccountsPanel } from "@/components/instagram/InstagramAccountsPanel";
import { TikTokAccountsPanel } from "@/components/tiktok/TikTokAccountsPanel";

type Preset = {
  views: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  reposts: number;
  drip_minutes: number;
  drip_percent_per_run: number;
  delivery_hours: number;
  mode: "auto" | "manual";
};

const DEFAULTS: Preset = {
  views: 5000,
  likes: 500,
  comments: 0,
  saves: 0,
  shares: 0,
  reposts: 0,
  drip_minutes: 60,
  drip_percent_per_run: 5,
  delivery_hours: 24,
  mode: "manual",
};

const FIELDS: { key: keyof Preset; label: string; icon: typeof Eye }[] = [
  { key: "views", label: "Views", icon: Eye },
  { key: "likes", label: "Likes", icon: Heart },
  { key: "comments", label: "Comments", icon: MessageCircle },
  { key: "saves", label: "Saves", icon: Bookmark },
  { key: "shares", label: "Shares", icon: Share2 },
  { key: "reposts", label: "Reposts", icon: Repeat2 },
];

// TikTok: ONLY the 4 types the live TikTok bundle has items for (views, likes,
// saves, shares). The bundle has NO comments/reposts items — offering them
// would fail at order time. Preset type is reused; comments/reposts stay 0
// and are never shown for TikTok.
const TT_FIELDS: { key: keyof Preset; label: string; icon: typeof Eye }[] = [
  { key: "views", label: "Views", icon: Eye },
  { key: "likes", label: "Likes", icon: Heart },
  { key: "saves", label: "Saves", icon: Bookmark },
  { key: "shares", label: "Shares", icon: Share2 },
];

const TT_DEFAULTS: Preset = {
  views: 5000,
  likes: 500,
  comments: 0,
  saves: 0,
  shares: 0,
  reposts: 0,
  drip_minutes: 60,
  drip_percent_per_run: 5,
  delivery_hours: 24,
  mode: "manual",
};

const HOUR_PRESETS = [6, 12, 24, 48, 72, 168];

function deriveSchedule(hours: number) {
  const h = Math.min(168, Math.max(1, hours));
  const runs = Math.min(48, Math.max(2, Math.round(h)));
  const intervalMinutes = Math.max(5, Math.round((h * 60) / runs));
  const percentPerRun = Math.max(1, Math.round(100 / runs));
  return { runs, intervalMinutes, percentPerRun };
}

export default function AutoBoost() {
  const { user } = useAuth();
  const [preset, setPreset] = useState<Preset>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("engagement_presets")
        .select("views,likes,comments,saves,shares,reposts,drip_minutes,drip_percent_per_run,delivery_hours,mode")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setPreset({
          views: data.views ?? 0,
          likes: data.likes ?? 0,
          comments: data.comments ?? 0,
          saves: data.saves ?? 0,
          shares: data.shares ?? 0,
          reposts: data.reposts ?? 0,
          drip_minutes: data.drip_minutes ?? 0,
          drip_percent_per_run: data.drip_percent_per_run ?? 0,
          delivery_hours: data.delivery_hours ?? 24,
          mode: (data.mode as "auto" | "manual") ?? "manual",
        });
      }
      setLoading(false);
    })();
  }, [user?.id]);

  const setNum = (key: keyof Preset, value: string) =>
    setPreset((p) => ({ ...p, [key]: Math.max(0, Math.floor(Number(value) || 0)) }));

  // --- TikTok state (fully separate from Instagram) ---
  const [ttPreset, setTtPreset] = useState<Preset>(TT_DEFAULTS);
  const [ttLoading, setTtLoading] = useState(true);
  const [ttSaving, setTtSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("tiktok_presets")
        .select("views,likes,comments,saves,shares,reposts,drip_minutes,drip_percent_per_run,delivery_hours,mode")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setTtPreset({
          views: data.views ?? 0,
          likes: data.likes ?? 0,
          comments: data.comments ?? 0,
          saves: data.saves ?? 0,
          shares: data.shares ?? 0,
          reposts: data.reposts ?? 0,
          drip_minutes: data.drip_minutes ?? 0,
          drip_percent_per_run: data.drip_percent_per_run ?? 0,
          delivery_hours: data.delivery_hours ?? 24,
          mode: (data.mode as "auto" | "manual") ?? "manual",
        });
      }
      setTtLoading(false);
    })();
  }, [user?.id]);

  const ttSetNum = (key: keyof Preset, value: string) =>
    setTtPreset((p) => ({ ...p, [key]: Math.max(0, Math.floor(Number(value) || 0)) }));

  const total = FIELDS.reduce((s, f) => s + (preset[f.key] as number), 0);
  const hours = preset.delivery_hours;
  const schedule = deriveSchedule(hours);
  const durationText = hours >= 24 ? `${(hours / 24).toFixed(hours % 24 === 0 ? 0 : 1)} din` : `${hours} ghante`;

  const ttTotal = TT_FIELDS.reduce((s, f) => s + (ttPreset[f.key] as number), 0);
  const ttHours = ttPreset.delivery_hours;
  const ttSchedule = deriveSchedule(ttHours);
  const ttDurationText = ttHours >= 24 ? `${(ttHours / 24).toFixed(ttHours % 24 === 0 ? 0 : 1)} din` : `${ttHours} ghante`;

  const save = async () => {
    if (!user) return;
    if (total === 0) {
      toast.error("Set at least one quantity");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("engagement_presets").upsert(
      {
        user_id: user.id,
        ...preset,
        mode: "auto",
        delivery_hours: hours,
        drip_minutes: schedule.intervalMinutes,
        drip_percent_per_run: schedule.percentPerRun,
      },
      { onConflict: "user_id" },
    );
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Auto-boost settings saved");
  };

  const ttSave = async () => {
    if (!user) return;
    if (ttTotal === 0) {
      toast.error("Set at least one quantity");
      return;
    }
    setTtSaving(true);
    const { error } = await supabase.from("tiktok_presets").upsert(
      {
        user_id: user.id,
        ...ttPreset,
        mode: "auto",
        delivery_hours: ttHours,
        drip_minutes: ttSchedule.intervalMinutes,
        drip_percent_per_run: ttSchedule.percentPerRun,
      },
      { onConflict: "user_id" },
    );
    setTtSaving(false);
    if (error) return toast.error(error.message);
    toast.success("TikTok Auto-boost settings saved");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 pb-24 lg:pb-10">
      <PageMeta
        title="Auto Boost Settings | OrganicSMM Pro"
        description="Set how many views, likes, comments, saves and shares are sent automatically on every new Instagram post — and views, likes, saves and shares on every new TikTok video."
      />

      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-background to-background p-4 sm:p-6">
        <div aria-hidden className="absolute -top-14 -right-10 w-48 h-48 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <Link
              to="/engagement-order"
              aria-label="OrganicSMM Pro — Full Engagement"
              className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden ring-1 ring-primary/40 shadow-[0_0_24px_hsl(var(--primary)/0.3)] transition-transform hover:scale-105"
            >
              <img src={logo} alt="OrganicSMM Pro logo" className="w-full h-full object-cover" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">Auto Boost</h1>
                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/40">
                  <Zap className="w-2.5 h-2.5" /> New post → auto order
                </span>
              </div>
              <p className="text-muted-foreground text-xs sm:text-sm mt-1 max-w-2xl">
                Decide how many views / likes / comments / saves / shares each new Instagram post gets — and views /
                likes / saves / shares for each new TikTok video. Manage it all here.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link to="/engagement-order"><ArrowLeft className="w-4 h-4 mr-1" /> Home</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3 items-start">
        <div className="space-y-5 lg:col-span-2 min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Instagram className="w-4 h-4" /> Instagram accounts</CardTitle>
              <CardDescription>
                Link your Instagram usernames — Auto Boost runs on their new posts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <InstagramAccountsPanel />
            </CardContent>
          </Card>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Per-post quantities</CardTitle>
                  <CardDescription>Total per post: {total.toLocaleString()}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {FIELDS.map(({ key, label, icon: Icon }) => (
                    <div key={key} className="min-w-0">
                      <Label className="flex items-center gap-2 text-muted-foreground">
                        <Icon className="w-3.5 h-3.5" /> {label}
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        value={preset[key] as number}
                        onChange={(e) => setNum(key, e.target.value)}
                        className="h-11 rounded-xl mt-1.5"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Timer className="w-4 h-4" /> Delivery time</CardTitle>
                  <CardDescription>
                    Exactly like the full engagement page — pick a window (e.g. 72 hours) and the organic engine spreads the
                    quantity with random run times and random batch sizes. Likes, comments, saves, shares and reposts follow
                    the views curve. No drip-feed, no fixed repeats.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {HOUR_PRESETS.map((h) => (
                      <Button
                        key={h}
                        type="button"
                        size="sm"
                        variant={preset.delivery_hours === h ? "default" : "outline"}
                        onClick={() => setPreset((p) => ({ ...p, delivery_hours: h }))}
                        className="rounded-full px-4"
                      >
                        {h < 24 ? `${h}h` : `${h / 24}d`}
                      </Button>
                    ))}
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Custom (hours, 1–168)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={168}
                      value={preset.delivery_hours}
                      onChange={(e) =>
                        setPreset((p) => ({
                          ...p,
                          delivery_hours: Math.min(168, Math.max(1, Math.floor(Number(e.target.value) || 1))),
                        }))
                      }
                      className="h-11 rounded-xl mt-1.5 max-w-xs"
                    />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 sm:p-4 text-sm">
                    Delivery completes in about <b>{durationText}</b> — the engine schedules roughly{" "}
                    <b>{schedule.runs} runs</b> at randomized times inside that window, each with a randomized quantity.
                    <div className="text-muted-foreground text-xs mt-1">
                      Example: {preset.views.toLocaleString()} views → ~
                      {Math.max(1, Math.ceil(preset.views / schedule.runs)).toLocaleString()} views per run on average, with
                      likes/comments/saves/shares ramping alongside the views.
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button onClick={save} disabled={saving} className="w-full h-12 text-base lg:hidden">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save settings</>}
              </Button>
            </>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-4 min-w-0">
          <Card className="border-primary/25 bg-gradient-to-b from-primary/10 via-background to-background">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><Settings2 className="w-4 h-4" /> Your Auto Boost</CardTitle>
              <CardDescription>Har naye post par ye milega</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Total per post</div>
                <div className="text-3xl font-bold tracking-tight mt-1">{total.toLocaleString()}</div>
              </div>
              <div className="space-y-2">
                {FIELDS.map(({ key, label, icon: Icon }) => (
                  <div key={key} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                    </span>
                    <b className="tabular-nums">{(preset[key] as number).toLocaleString()}</b>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm space-y-1">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Delivery</span><b>{durationText}</b></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Runs</span><b>~{schedule.runs}</b></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Views / run</span><b>~{Math.max(1, Math.ceil(preset.views / schedule.runs)).toLocaleString()}</b></div>
              </div>
              <Button onClick={save} disabled={saving || loading} className="w-full h-12 text-base">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save settings</>}
              </Button>
              <p className="text-xs text-muted-foreground text-center">Save karne ke baad hi Auto Boost naye posts par chalega.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><MousePointerClick className="w-4 h-4" /> Kaise kaam karta hai</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex gap-3">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                <p><b>1. Account link karo</b><span className="text-muted-foreground"> — username daalo, profile aur posts load honge.</span></p>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                <p><b>2. Quantities + delivery set karo</b><span className="text-muted-foreground"> — upar wale hisaab se, phir Save dabao.</span></p>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                <p><b>3. Naya post aaye to Check dabao</b><span className="text-muted-foreground"> — auto check off hai, isliye Check dabane par hi naya post detect hoga aur order lag jayega.</span></p>
              </div>
              <div className="flex gap-3">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                <p><b>4. TikTok ke liye bhi wahi</b><span className="text-muted-foreground"> — neeche TikTok account link karo, quantities + delivery set karo, Save dabao, phir naye video par Check dabao.</span></p>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* ---- TikTok section: mirrors the Instagram section above, fully separate state ---- */}
      <div className="grid gap-5 lg:grid-cols-3 items-start">
        <div className="space-y-5 lg:col-span-2 min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Music2 className="w-4 h-4" /> TikTok accounts</CardTitle>
              <CardDescription>
                Link your TikTok usernames — Auto Boost runs on their new videos.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TikTokAccountsPanel />
            </CardContent>
          </Card>

          {ttLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Per-video quantities</CardTitle>
                  <CardDescription>Total per video: {ttTotal.toLocaleString()}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {TT_FIELDS.map(({ key, label, icon: Icon }) => (
                    <div key={key} className="min-w-0">
                      <Label className="flex items-center gap-2 text-muted-foreground">
                        <Icon className="w-3.5 h-3.5" /> {label}
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        value={ttPreset[key] as number}
                        onChange={(e) => ttSetNum(key, e.target.value)}
                        className="h-11 rounded-xl mt-1.5"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Timer className="w-4 h-4" /> Delivery time</CardTitle>
                  <CardDescription>
                    Exactly like the full engagement page — pick a window (e.g. 72 hours) and the organic engine spreads the
                    quantity with random run times and random batch sizes. Likes, saves and shares follow
                    the views curve. No drip-feed, no fixed repeats.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {HOUR_PRESETS.map((h) => (
                      <Button
                        key={h}
                        type="button"
                        size="sm"
                        variant={ttPreset.delivery_hours === h ? "default" : "outline"}
                        onClick={() => setTtPreset((p) => ({ ...p, delivery_hours: h }))}
                        className="rounded-full px-4"
                      >
                        {h < 24 ? `${h}h` : `${h / 24}d`}
                      </Button>
                    ))}
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Custom (hours, 1–168)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={168}
                      value={ttPreset.delivery_hours}
                      onChange={(e) =>
                        setTtPreset((p) => ({
                          ...p,
                          delivery_hours: Math.min(168, Math.max(1, Math.floor(Number(e.target.value) || 1))),
                        }))
                      }
                      className="h-11 rounded-xl mt-1.5 max-w-xs"
                    />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 sm:p-4 text-sm">
                    Delivery completes in about <b>{ttDurationText}</b> — the engine schedules roughly{" "}
                    <b>{ttSchedule.runs} runs</b> at randomized times inside that window, each with a randomized quantity.
                    <div className="text-muted-foreground text-xs mt-1">
                      Example: {ttPreset.views.toLocaleString()} views → ~
                      {Math.max(1, Math.ceil(ttPreset.views / ttSchedule.runs)).toLocaleString()} views per run on average, with
                      likes/saves/shares ramping alongside the views.
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button onClick={ttSave} disabled={ttSaving} className="w-full h-12 text-base lg:hidden">
                {ttSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save TikTok settings</>}
              </Button>
            </>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-4 min-w-0">
          <Card className="border-primary/25 bg-gradient-to-b from-primary/10 via-background to-background">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><Settings2 className="w-4 h-4" /> Your TikTok Auto Boost</CardTitle>
              <CardDescription>Har naye video par ye milega</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Total per video</div>
                <div className="text-3xl font-bold tracking-tight mt-1">{ttTotal.toLocaleString()}</div>
              </div>
              <div className="space-y-2">
                {TT_FIELDS.map(({ key, label, icon: Icon }) => (
                  <div key={key} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                    </span>
                    <b className="tabular-nums">{(ttPreset[key] as number).toLocaleString()}</b>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm space-y-1">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Delivery</span><b>{ttDurationText}</b></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Runs</span><b>~{ttSchedule.runs}</b></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Views / run</span><b>~{Math.max(1, Math.ceil(ttPreset.views / ttSchedule.runs)).toLocaleString()}</b></div>
              </div>
              <Button onClick={ttSave} disabled={ttSaving || ttLoading} className="w-full h-12 text-base">
                {ttSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save TikTok settings</>}
              </Button>
              <p className="text-xs text-muted-foreground text-center">Save karne ke baad hi TikTok Auto Boost naye videos par chalega.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
