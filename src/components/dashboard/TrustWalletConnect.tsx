import { useEffect, useRef, useState } from "react";
import type { EthereumProvider } from "@walletconnect/ethereum-provider";
import { LoaderCircle, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;
const supportedChains = [1, 56, 137];

const chainNames: Record<number, string> = {
  1: "Ethereum",
  56: "BNB Chain",
  137: "Polygon",
};

const TrustWalletConnect = () => {
  const providerRef = useRef<EthereumProvider | null>(null);
  const [provider, setProvider] = useState<EthereumProvider | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!provider) return;

    const onAccountsChanged = (accounts: string[]) => {
      setAddress(accounts[0] ?? null);
    };
    const onChainChanged = (chain: string) => {
      setChainId(Number.parseInt(chain, 16));
    };
    const onDisconnected = () => {
      setAddress(null);
      setChainId(null);
    };

    provider.on("accountsChanged", onAccountsChanged);
    provider.on("chainChanged", onChainChanged);
    provider.on("disconnect", onDisconnected);
    provider.on("session_delete", onDisconnected);

    return () => {
      provider.removeListener("accountsChanged", onAccountsChanged);
      provider.removeListener("chainChanged", onChainChanged);
      provider.removeListener("disconnect", onDisconnected);
      provider.removeListener("session_delete", onDisconnected);
    };
  }, [provider]);

  const syncProviderState = (walletProvider: EthereumProvider) => {
    setAddress(walletProvider.accounts[0] ?? null);
    setChainId(walletProvider.chainId || null);
  };

  const connect = async () => {
    if (!projectId) {
      toast.error("WalletConnect is not configured for this deployment.");
      return;
    }

    setConnecting(true);
    try {
      let walletProvider = providerRef.current;
      if (!walletProvider) {
        const { EthereumProvider: EthereumProviderFactory } = await import("@walletconnect/ethereum-provider");
        walletProvider = await EthereumProviderFactory.init({
          projectId,
          chains: [supportedChains[0]],
          optionalChains: supportedChains.slice(1),
          showQrModal: true,
          qrModalOptions: { themeMode: "dark" },
          metadata: {
            name: "MT5 Hedged Equity",
            description: "Read-only wallet connection for the MT5 Hedged Equity dashboard.",
            url: window.location.origin,
            icons: [],
          },
        });
        providerRef.current = walletProvider;
        setProvider(walletProvider);
      }

      if (!walletProvider.connected) {
        await walletProvider.connect();
      }
      syncProviderState(walletProvider);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not connect to Trust Wallet.";
      toast.error(message);
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    const walletProvider = providerRef.current;
    if (!walletProvider) return;

    setConnecting(true);
    try {
      await walletProvider.disconnect();
      setAddress(null);
      setChainId(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not disconnect the wallet.";
      toast.error(message);
    } finally {
      setConnecting(false);
    }
  };

  if (address) {
    const shortAddress = `${address.slice(0, 6)}…${address.slice(-4)}`;
    const networkName = chainId ? chainNames[chainId] ?? `Chain ${chainId}` : "Wallet connected";

    return (
      <div className="flex items-center gap-1.5" aria-label={`Trust Wallet connected on ${networkName}`}>
        <span className="hidden text-xs text-profit md:inline" title={address}>
          {networkName}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2 text-xs"
          onClick={disconnect}
          disabled={connecting}
          aria-label={`Disconnect Trust Wallet account ${address}`}
          title={`Disconnect ${address}`}
        >
          <Wallet data-icon="inline-start" />
          {shortAddress}
        </Button>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-8 px-2 text-xs"
      onClick={connect}
      disabled={connecting}
      aria-label="Connect Trust Wallet with WalletConnect"
    >
      {connecting ? <LoaderCircle data-icon="inline-start" className="animate-spin" /> : <Wallet data-icon="inline-start" />}
      <span className="hidden sm:inline">Connect wallet</span>
      <span className="sm:hidden">Wallet</span>
      {connecting && <span className="sr-only">Connecting to WalletConnect</span>}
    </Button>
  );
};

export default TrustWalletConnect;
