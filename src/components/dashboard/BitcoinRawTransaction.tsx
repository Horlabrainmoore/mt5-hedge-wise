import { useState } from 'react';
import { AlertCircle, Check, Copy, LoaderCircle, ShieldAlert, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const SAMPLE_INPUTS = JSON.stringify([{ txid: '546263a196ce5cf674d5002afc0231ab417c2e971fd4ed1735c7a4c63f44720b', vout: 0 }], null, 2);
const SAMPLE_OUTPUTS = JSON.stringify({ '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa': 0.01 }, null, 2);

type RpcResponse = {
  result?: string;
  error?: { message?: string; code?: number } | string;
};

function validateRequest(inputs: unknown, outputs: unknown, locktime: number): string | null {
  if (!Array.isArray(inputs) || inputs.length === 0) return 'Add at least one transaction input.';
  if (!inputs.every((input) =>
    input && typeof input === 'object' &&
    typeof input.txid === 'string' && /^[a-fA-F0-9]{64}$/.test(input.txid) &&
    Number.isInteger(input.vout) && input.vout >= 0,
  )) return 'Each input needs a 64-character transaction ID and a non-negative output index.';

  const outputEntries = Array.isArray(outputs) ? outputs : outputs && typeof outputs === 'object' ? Object.entries(outputs) : [];
  if (outputEntries.length === 0) return 'Add at least one transaction output.';
  if (!Number.isInteger(locktime) || locktime < 0 || locktime > 0xffffffff) return 'Locktime must be an integer between 0 and 4,294,967,295.';
  return null;
}

export default function BitcoinRawTransaction() {
  const [apiKey, setApiKey] = useState('');
  const [inputsText, setInputsText] = useState(SAMPLE_INPUTS);
  const [outputsText, setOutputsText] = useState(SAMPLE_OUTPUTS);
  const [locktime, setLocktime] = useState('0');
  const [replaceable, setReplaceable] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function createTransaction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult('');
    setError('');
    setCopied(false);

    if (!apiKey.trim()) {
      setError('Enter an Alchemy API key to continue.');
      return;
    }

    let inputs: unknown;
    let outputs: unknown;
    try {
      inputs = JSON.parse(inputsText);
      outputs = JSON.parse(outputsText);
    } catch {
      setError('Inputs and outputs must contain valid JSON.');
      return;
    }

    const parsedLocktime = Number(locktime);
    const validationError = validateRequest(inputs, outputs, parsedLocktime);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`https://bitcoin-mainnet.g.alchemy.com/v2/${encodeURIComponent(apiKey.trim())}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'createrawtransaction',
          params: [inputs, outputs, parsedLocktime, replaceable],
        }),
      });
      const payload = await response.json() as RpcResponse;
      if (!response.ok || payload.error || typeof payload.result !== 'string') {
        const message = typeof payload.error === 'string' ? payload.error : payload.error?.message;
        throw new Error(message || `Alchemy returned HTTP ${response.status}.`);
      }
      setResult(payload.result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not create the raw transaction.');
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
  }

  return (
    <Card id="bitcoin-transaction" className="border-border/80">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" /> Bitcoin raw transaction
          </CardTitle>
          <CardDescription>Create an unsigned Bitcoin mainnet transaction from selected UTXOs and outputs.</CardDescription>
        </div>
        <Badge variant="secondary">Alchemy · Mainnet</Badge>
      </CardHeader>
      <CardContent>
        <Alert className="mb-5 border-warning/40 bg-warning/5">
          <ShieldAlert className="size-4" />
          <AlertTitle>Unsigned only</AlertTitle>
          <AlertDescription>This creates transaction hex only. It does not sign, store, or broadcast the transaction. Verify every input, address, amount, and fee before using the result.</AlertDescription>
        </Alert>

        <form className="flex flex-col gap-4" onSubmit={createTransaction}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="alchemy-api-key">Alchemy API key</Label>
            <Input id="alchemy-api-key" type="password" autoComplete="off" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Enter your Alchemy API key" aria-describedby="alchemy-key-note" />
            <p id="alchemy-key-note" className="text-xs text-muted-foreground">Used for this request only; not saved by this app. The key is sent directly to Alchemy and is visible in your browser&apos;s network tools.</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="transaction-inputs">Inputs · JSON array</Label>
              <Textarea id="transaction-inputs" className="min-h-36 font-mono text-xs" spellCheck={false} value={inputsText} onChange={(event) => setInputsText(event.target.value)} aria-describedby="transaction-inputs-help" />
              <p id="transaction-inputs-help" className="text-xs text-muted-foreground">Each input uses a 64-character txid and an integer vout.</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="transaction-outputs">Outputs · JSON object or array</Label>
              <Textarea id="transaction-outputs" className="min-h-36 font-mono text-xs" spellCheck={false} value={outputsText} onChange={(event) => setOutputsText(event.target.value)} aria-describedby="transaction-outputs-help" />
              <p id="transaction-outputs-help" className="text-xs text-muted-foreground">Address keys map to BTC amounts; use a &quot;data&quot; key for hex payloads.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="transaction-locktime">Locktime</Label>
              <Input id="transaction-locktime" type="number" min="0" max="4294967295" step="1" value={locktime} onChange={(event) => setLocktime(event.target.value)} />
            </div>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm">
              <input type="checkbox" className="accent-primary" checked={replaceable} onChange={(event) => setReplaceable(event.target.checked)} />
              Mark replaceable (BIP125)
            </label>
          </div>

          {error && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertTitle>Transaction request failed</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={loading}>
              {loading ? <LoaderCircle className="animate-spin" data-icon="inline-start" /> : null}
              {loading ? 'Creating transaction…' : 'Create unsigned transaction'}
            </Button>
            <span className="text-xs text-muted-foreground">Bitcoin Mainnet · RPC method: createrawtransaction</span>
          </div>
        </form>

        {result && (
          <section className="mt-5 flex flex-col gap-3" aria-labelledby="transaction-result-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 id="transaction-result-heading" className="text-sm font-semibold">Unsigned transaction hex</h3>
                <p className="text-xs text-muted-foreground">Keep this unsigned until it has been independently reviewed.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={copyResult}>
                {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                {copied ? 'Copied' : 'Copy hex'}
              </Button>
            </div>
            <Textarea readOnly aria-label="Unsigned transaction hex result" className="min-h-28 break-all font-mono text-xs" value={result} />
          </section>
        )}
      </CardContent>
    </Card>
  );
}
