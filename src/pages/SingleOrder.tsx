import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShoppingCart, Search, History, Loader2, Clock, RefreshCw, Ban, ArrowRight, Wallet, CheckCircle2, Globe, Instagram, Youtube, Facebook, Music2, Send, Twitter, Eye, Heart, MessageCircle, Bookmark, Share2, Users, UserPlus, BarChart3, SlidersHorizontal, Repeat, Gauge, ShieldCheck, Star, AlertCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageMeta } from '@/components/seo/PageMeta';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useCurrency } from '@/hooks/useCurrency';
import { singleOrderAction, useSingleOrderServices } from '@/hooks/useSingleOrderServices';
import { SINGLE_PLATFORMS, SINGLE_CATEGORIES, singleOrderTotal, validateSingleOrder, commentLines, findServiceNumber, serviceCategory } from '@/lib/single-order';
import { toast } from 'sonner';
const platformIcons = { Instagram, YouTube: Youtube, TikTok: Music2, Facebook, Telegram: Send, 'Twitter/X': Twitter, Spotify: Music2, Other: Globe, All: Globe };
const categoryIcons = { Views: Eye, Likes: Heart, Comments: MessageCircle, Saves: Bookmark, Shares: Share2, Followers: Users, Subscribers: UserPlus, 'Reach/Impressions': BarChart3, Custom: SlidersHorizontal, Reposts: Repeat };
const PIcon = (name?: string) => platformIcons[(name || 'Other') as keyof typeof platformIcons] || Globe;
const Badge = ({ name, size = 'h-9 w-9' }: { name?: string; size?: string }) => { const I = PIcon(name); return <span className={`grid ${size} shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm`}><I className="h-4 w-4" /></span>; };
const Section = ({ title, dot = 'bg-primary', children }: { title: string; dot?: string; children: React.ReactNode }) => <div className="min-w-0 space-y-3"><h3 className="flex items-center gap-3 text-lg font-bold tracking-normal text-primary"><span className={`h-3 w-3 rounded-full ${dot}`} />{title}</h3>{children}</div>;
export default function SingleOrder() {
  const [params] = useSearchParams();
  const { data: services = [], isLoading, error, refetch } = useSingleOrderServices();
  const { wallet, refreshWallet } = useAuth();
  const { formatPrice } = useCurrency();
  const [platform, setPlatform] = useState('All');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [serviceId, setServiceId] = useState(params.get('service') || '');
  const [link, setLink] = useState('');
  const [quantity, setQuantity] = useState('');
  const [comments, setComments] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ order_number: number; status: string; message?: string; refunded?: boolean } | null>(null);
  const request = useRef<{ fingerprint: string; id: string } | null>(null);
  const submitting = useRef(false);
  const exact = findServiceNumber(services, search);
  const requested = services.find(s => s.id === serviceId || String(s.service_no) === serviceId);
  const currentPlatform = exact?.platform || platform;
  const currentCategory = exact ? serviceCategory(exact.category) : category;
  const filtered = useMemo(() => services.filter(s => (s.is_active || s.id === exact?.id) && (currentPlatform === 'All' || s.platform === currentPlatform) && (currentCategory === 'All' || serviceCategory(s.category) === currentCategory) && `${s.name} ${s.category} ${s.service_no}`.toLowerCase().includes(search.toLowerCase().replace(/^#/, ''))), [services, currentPlatform, currentCategory, search]);
  const selected = exact || filtered.find(s => s.id === requested?.id) || filtered[0];
  const custom = selected?.service_type === 'custom_comments';
  const lines = commentLines(comments);
  const count = custom ? lines.length : Number(quantity);
  const total = singleOrderTotal(count || 0, Number(selected?.price_per_k || 0));
  const issue = validateSingleOrder(selected, link.trim(), count, Number(wallet?.balance || 0));
  const quantityIssue = selected && count > 0 && (count < selected.min_quantity || count > selected.max_quantity) ? `Quantity must be between ${selected.min_quantity.toLocaleString()} and ${selected.max_quantity.toLocaleString()}` : null;
  const insufficient = total > Number(wallet?.balance || 0);
  const choose = (id: string) => { setServiceId(id); setQuantity(''); setComments(''); setResult(null); };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting.current || !selected || issue) return;
    submitting.current = true; setBusy(true); setResult(null);
    const fingerprint = JSON.stringify([selected.id, link.trim(), count, custom ? lines : []]);
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, id: crypto.randomUUID() };
    try {
      const data = await singleOrderAction({ action: 'place', catalogue_id: selected.id, link: link.trim(), quantity: count, request_id: request.current.id, ...(custom ? { comments: lines.join('\n') } : {}) });
      setResult(data); await refreshWallet();
      toast[data.refunded ? 'error' : 'success'](data.refunded ? 'Provider rejected the order. Wallet refunded.' : `Order #${data.order_number} created`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not place order'); }
    finally { submitting.current = false; setBusy(false); }
  };
  const groups = useMemo(() => { const m = new Map<string, { key: string; platform: string; category: string; count: number }>(); services.filter(s => s.is_active).forEach(s => { const c = serviceCategory(s.category); const key = `${s.platform}|${c}`; const g = m.get(key); if (g) g.count++; else m.set(key, { key, platform: s.platform, category: c, count: 1 }); }); return [...m.values()].sort((a, b) => SINGLE_PLATFORMS.indexOf(a.platform) - SINGLE_PLATFORMS.indexOf(b.platform) || SINGLE_CATEGORIES.indexOf(a.category) - SINGLE_CATEGORIES.indexOf(b.category)); }, [services]);
  const groupKey = currentPlatform !== 'All' && currentCategory !== 'All' ? `${currentPlatform}|${currentCategory}` : '';
  const field = 'h-14 w-full rounded-2xl border-border bg-secondary/40 px-4 text-base shadow-inner';
  const tiles = selected ? [
    { icon: Clock, label: 'Start time', value: selected.average_time || '—', tone: 'bg-sky-500/15 text-sky-400' },
    { icon: Gauge, label: 'Speed', value: selected.speed || '—', tone: 'bg-amber-500/15 text-amber-400' },
    { icon: RefreshCw, label: 'Refill', value: selected.refill || 'No', tone: 'bg-emerald-500/15 text-emerald-400' },
    { icon: Ban, label: 'Cancel', value: selected.cancel_allowed || 'No', tone: 'bg-blue-500/15 text-blue-400' },
    { icon: ShieldCheck, label: 'Drop', value: selected.drop_type || '—', tone: 'bg-violet-500/15 text-violet-400' },
    { icon: Star, label: 'Quality', value: selected.quality || 'Standard', tone: 'bg-orange-500/15 text-orange-400' },
  ] : [];
  return <DashboardLayout><PageMeta title="Single Order — OrganicSMM Pro" description="Choose a social platform and service, check limits and pricing, and place a Single Order with OrganicSMM Pro." canonicalPath="/single-order" /><div className="mx-auto min-w-0 max-w-2xl space-y-6 pb-28 sm:pb-20">
    <div className="relative"><Search className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search service" placeholder="Search services or #1005" maxLength={500} value={search} onChange={e => { setSearch(e.target.value); setResult(null); }} className="h-14 rounded-full border-border bg-secondary/40 pl-14 text-base shadow-inner" /></div>
    {error && <div role="alert" className="text-destructive">Services could not load. <Button variant="outline" onClick={() => refetch()}>Retry</Button></div>}
    <form onSubmit={submit} className="min-w-0 space-y-6">
      <Section title="Category"><Select value={groupKey} onValueChange={v => { const [p, c] = v.split('|'); setPlatform(p); setCategory(c); setSearch(''); choose(''); }} disabled={isLoading}><SelectTrigger aria-label="Category" className={`${field} [&>span]:min-w-0 [&>span]:truncate`}><SelectValue placeholder={isLoading ? 'Loading…' : 'All categories'} /></SelectTrigger><SelectContent className="max-h-80 rounded-2xl">{groups.map(g => <SelectItem key={g.key} value={g.key} className="py-2.5"><span className="flex items-center gap-3"><Badge name={g.platform} size="h-8 w-8" /><span className="text-base">{g.platform} {g.category}</span></span></SelectItem>)}</SelectContent></Select></Section>
      <Section title="Service"><Select value={selected?.id || ''} onValueChange={choose} disabled={isLoading || !filtered.length}><SelectTrigger aria-label="Service" className={`${field} [&>span]:min-w-0 [&>span]:truncate`}><SelectValue placeholder={isLoading ? 'Loading services…' : 'No matching services'}>{selected && <span className="flex min-w-0 items-center gap-3"><Badge name={selected.platform} size="h-8 w-8" /><span className="truncate"><b className="text-primary">{selected.service_no}</b> – {selected.name}</span></span>}</SelectValue></SelectTrigger><SelectContent className="max-h-96 max-w-[calc(100vw-2rem)] rounded-2xl">{filtered.map(s => <SelectItem value={s.id} key={s.id} className="py-2.5"><span className="flex min-w-0 items-start gap-3"><Badge name={s.platform} size="h-8 w-8" /><span className="min-w-0 whitespace-normal break-words text-sm"><b className="text-primary">{s.service_no}</b> – {s.name}<span className="block text-xs text-muted-foreground">{formatPrice(Number(s.price_per_k))} / 1000 · Min {s.min_quantity.toLocaleString()} · Max {s.max_quantity.toLocaleString()}</span></span></span></SelectItem>)}</SelectContent></Select></Section>
      {selected && <Section title="Description"><div className="rounded-3xl border border-border bg-secondary/30 p-5"><div className="grid grid-cols-3 gap-x-2 gap-y-6">{tiles.map(t => <div key={t.label} className="flex min-w-0 flex-col items-center text-center"><span className={`grid h-14 w-14 place-items-center rounded-full ${t.tone}`}><t.icon className="h-6 w-6" /></span><span className="mt-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t.label}</span><span className="mt-1 line-clamp-2 break-words text-sm font-bold uppercase">{t.value}</span></div>)}</div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-center"><div><p className="text-xs uppercase text-muted-foreground">Rate / 1000</p><p className="font-bold text-primary">{formatPrice(Number(selected.price_per_k))}</p></div><div><p className="text-xs uppercase text-muted-foreground">Min / Max</p><p className="font-bold">{selected.min_quantity.toLocaleString()} / {selected.max_quantity.toLocaleString()}</p></div></div><div className="mt-4 border-t border-border pt-4"><p className="flex items-center gap-2 font-bold"><AlertCircle className="h-5 w-5 text-amber-400" />Read before you order:</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{selected.description || selected.name}</p></div></div></Section>}
      <Section title="Link" dot="bg-amber-400"><Input id="single-link" type="url" maxLength={2000} required value={link} onChange={e => { setLink(e.target.value); setResult(null); }} placeholder="https://" className={field} /></Section>
      <Section title={custom ? 'Custom comments' : 'Quantity'} dot="bg-emerald-400">{custom ? <><Textarea id="single-comments" required maxLength={100000} value={comments} onChange={e => { setComments(e.target.value); setResult(null); }} placeholder="One comment per line" className="min-h-36 rounded-2xl bg-secondary/40" /><p className="text-sm">Quantity: {count}</p></> : <Input id="single-quantity" type="number" step="1" min={selected?.min_quantity || 1} max={selected?.max_quantity} required value={quantity} onChange={e => { setQuantity(e.target.value); setResult(null); }} placeholder={selected ? `${selected.min_quantity} – ${selected.max_quantity}` : 'Enter quantity'} className={field} />}{selected && <p className="text-xs text-muted-foreground">Min: {selected.min_quantity.toLocaleString()} · Max: {selected.max_quantity.toLocaleString()}</p>}{quantityIssue && <p role="alert" className="text-sm text-destructive">{quantityIssue}</p>}</Section>
      <div className="rounded-3xl border border-border bg-secondary/30 p-5 space-y-4"><div className="flex items-end justify-between gap-3"><div><p className="text-xs uppercase text-muted-foreground">Total charge</p><p className="text-3xl font-bold text-primary">{formatPrice(total)}</p></div><p className="text-right text-xs text-muted-foreground">Wallet<br /><b className="text-sm text-foreground">{formatPrice(Number(wallet?.balance || 0))}</b></p></div><Button type="submit" disabled={busy || !selected || !!result || !!issue} className="h-14 w-full gap-2 rounded-2xl text-base">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShoppingCart className="h-5 w-5" />}Place Order<ArrowRight className="h-5 w-5" /></Button>{insufficient && <Button asChild variant="outline" className="h-12 w-full gap-2 rounded-2xl"><Link to="/wallet"><Wallet className="h-4 w-4" />Add funds</Link></Button>}<Button asChild variant="ghost" className="w-full gap-2"><Link to="/orders"><History className="h-4 w-4" />Order History</Link></Button></div>
    </form>
    {result && <div role="status" className="rounded-lg border border-border p-4 space-y-3"><p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 text-primary" />Order #{result.order_number} · {result.status}</p><p className="text-sm text-muted-foreground">{result.message || (result.refunded ? 'Your wallet has been refunded.' : 'Your order is saved in Order History.')}</p><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/orders">View Order History</Link></Button><Button variant="ghost" onClick={() => { request.current = null; setResult(null); setQuantity(''); setComments(''); }}>New Order</Button></div></div>}
  </div></DashboardLayout>;
}
