import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw, Send } from 'lucide-react';

type AlertRow = {
  id: string; created_at: string; method: string; amount: number | null; currency: string | null;
  amount_inr: number | null; user_label: string | null; kind: string; send_status: string; error: string | null;
};

const inr = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const KIND: Record<string, string> = { success: '✅ Deposit', review: '⏳ Review', rejected: '❌ Rejected' };

export default function AdminTelegramAlerts() {
  const { data, refetch, isFetching, isLoading } = useQuery({
    queryKey: ['telegram_payment_alerts'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('telegram_payment_alerts')
        .select('id,created_at,method,amount,currency,amount_inr,user_label,kind,send_status,error')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) throw error;
      return (data ?? []) as AlertRow[];
    },
    refetchInterval: 20_000,
  });
  const rows = data ?? [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Send className="h-7 w-7 text-primary" />
              Telegram Alerts History
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Payment alerts sent to admin Telegram chats</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <Card className="glass-card">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Telegram</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Loading…</TableCell></TableRow>}
                {!isLoading && rows.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No alerts yet</TableCell></TableRow>
                )}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {new Date(r.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </TableCell>
                    <TableCell>{r.method}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {r.amount_inr != null ? inr(Number(r.amount_inr)) : `${r.amount ?? '—'} ${r.currency ?? ''}`}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate">{r.user_label ?? '—'}</TableCell>
                    <TableCell>{KIND[r.kind] ?? r.kind}</TableCell>
                    <TableCell>
                      <Badge variant={r.send_status === 'sent' ? 'default' : r.send_status === 'failed' ? 'destructive' : 'secondary'} title={r.error ?? ''}>
                        {r.send_status}
                      </Badge>
                      {r.error && <div className="text-[11px] text-muted-foreground mt-1 max-w-[220px] truncate" title={r.error}>{r.error}</div>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
