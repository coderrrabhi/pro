import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Code2, Copy, KeyRound, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = 'https://organicsmm.pro/api/v2';

const ACTIONS: { action: string; params: string; example: string; response: string }[] = [
  { action: 'services', params: 'key, action', example: 'key=YOUR_KEY&action=services',
    response: '[{"service":1001,"name":"Instagram Views","type":"Default","category":"Instagram Views","rate":"12.00","min":"100","max":"100000","refill":false,"cancel":false}]' },
  { action: 'add', params: 'key, action, service, link, quantity (or comments: one per line for Custom Comments)', example: 'key=YOUR_KEY&action=add&service=1001&link=https://instagram.com/p/xyz&quantity=1000',
    response: '{"order":23501}' },
  { action: 'status', params: 'key, action, order', example: 'key=YOUR_KEY&action=status&order=23501',
    response: '{"charge":"12.00","start_count":"3572","status":"Partial","remains":"157","currency":"INR"}' },
  { action: 'status (multiple)', params: 'key, action, orders (comma separated, max 100)', example: 'key=YOUR_KEY&action=status&orders=1,10,100',
    response: '{"1":{"charge":"12.00","start_count":"0","status":"Completed","remains":"0","currency":"INR"},"10":{"error":"Incorrect order ID"}}' },
  { action: 'refill', params: 'key, action, order', example: 'key=YOUR_KEY&action=refill&order=23501', response: '{"refill":1}' },
  { action: 'refill_status', params: 'key, action, refill', example: 'key=YOUR_KEY&action=refill_status&refill=1', response: '{"status":"Completed"}' },
  { action: 'cancel', params: 'key, action, orders (comma separated)', example: 'key=YOUR_KEY&action=cancel&orders=23501,23502',
    response: '[{"order":23501,"cancel":1},{"order":23502,"cancel":{"error":"Incorrect order ID"}}]' },
  { action: 'balance', params: 'key, action', example: 'key=YOUR_KEY&action=balance', response: '{"balance":"100.84","currency":"INR"}' },
];

function copy(text: string) {
  navigator.clipboard.writeText(text);
  toast.success('Copied');
}

export default function ApiV2() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: meta } = useQuery({
    queryKey: ['user_api_key', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await (supabase as any).from('user_api_keys').select('key_prefix,created_at,last_used_at').eq('user_id', user!.id).maybeSingle();
      return data as { key_prefix: string; created_at: string; last_used_at: string | null } | null;
    },
  });

  const generate = async () => {
    if (meta && !confirm('Purani key turant band ho jayegi. Nayi key banayein?')) return;
    setBusy(true);
    const { data, error } = await (supabase as any).rpc('generate_my_api_key');
    setBusy(false);
    if (error || !data) return toast.error('Could not generate key, please try again');
    setFreshKey(data as string);
    qc.invalidateQueries({ queryKey: ['user_api_key'] });
    toast.success('New API key generated — copy it now');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2"><Code2 className="h-7 w-7 text-primary" /> API</h1>
          <p className="text-muted-foreground text-sm mt-1">Perfect Panel v2 standard — add it as a provider in any SMM panel.</p>
        </div>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" /> Your API key</CardTitle>
            <CardDescription>Your full key is shown only once. If you lose it, regenerate — the old key will stop working.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {freshKey ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <code className="flex-1 break-all rounded-md bg-muted px-3 py-2 text-sm">{freshKey}</code>
                <Button onClick={() => copy(freshKey)}><Copy className="h-4 w-4 mr-2" />Copy</Button>
              </div>
            ) : meta ? (
              <div className="text-sm">
                Active key: <code className="rounded bg-muted px-2 py-1">{meta.key_prefix}••••••••</code>
                <span className="text-muted-foreground ml-2">
                  {meta.last_used_at ? `last used ${new Date(meta.last_used_at).toLocaleString('en-IN')}` : 'not used yet'}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No API key yet.</p>
            )}
            <Button variant={meta ? 'outline' : 'default'} onClick={generate} disabled={busy || !user}>
              <RefreshCw className={`h-4 w-4 mr-2 ${busy ? 'animate-spin' : ''}`} />
              {meta ? 'Regenerate key' : 'Generate API key'}
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-5 grid gap-3 sm:grid-cols-3 text-sm">
            <div><p className="text-muted-foreground">API URL</p>
              <button className="font-mono text-primary break-all text-left" onClick={() => copy(API_URL)}>{API_URL}</button></div>
            <div><p className="text-muted-foreground">HTTP Method</p><p className="font-mono">POST</p></div>
            <div><p className="text-muted-foreground">Response</p><p className="font-mono">JSON · currency INR</p></div>
            <p className="sm:col-span-3 text-muted-foreground">Send parameters as form-data, x-www-form-urlencoded or a JSON body. Rates are per 1000 quantity.</p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {ACTIONS.map((a) => (
            <Card key={a.action} className="glass-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Badge>{a.action}</Badge></CardTitle>
                <CardDescription>Parameters: <code>{a.params}</code></CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p className="text-muted-foreground">Example request</p>
                <pre className="rounded-md bg-muted p-3 overflow-x-auto">curl -X POST {API_URL} -d "{a.example}"</pre>
                <p className="text-muted-foreground">Example response</p>
                <pre className="rounded-md bg-muted p-3 overflow-x-auto whitespace-pre-wrap break-all">{a.response}</pre>
              </CardContent>
            </Card>
          ))}
          <Card className="glass-card"><CardContent className="p-5 text-xs text-muted-foreground">
            On error, every action returns <code>{'{"error":"..."}'}</code> for example <code>Invalid API key</code>, <code>Incorrect service ID</code>, <code>Incorrect quantity</code>, <code>Not enough funds</code>.
          </CardContent></Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
