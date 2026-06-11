"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, isAddress } from "viem";
import { ConnectButton } from "./ConnectButton";
import { SendPanel } from "./SendPanel";
const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const FONT = '"Arial Narrow", "Roboto Condensed", sans-serif';
const fmt = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const usd = (w?: bigint) => w === undefined ? "0.00" : Number(formatEther(w)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ST = ["Funded 🔒", "Released ✓", "Refunded ↩"];
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "seller", type: "address" }, { name: "desc", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "release", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "refund", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "get", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "buyer", type: "address" }, { name: "seller", type: "address" }, { name: "desc", type: "string" }, { name: "amount", type: "uint256" }, { name: "status", type: "uint8" }, { name: "at", type: "uint256" }] }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
function Row({ id, me, busy, write }: { id: bigint; me?: string; busy: boolean; write: (fn: string, args: any[]) => void }) {
  const { data: d } = useReadContract({ address: ADDR, abi: ABI, functionName: "get", args: [id] });
  if (!d) return null;
  const isBuyer = me?.toLowerCase() === d.buyer.toLowerCase(); const isSeller = me?.toLowerCase() === d.seller.toLowerCase();
  return (<div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2 hover:border-violet-500/40 transition-colors"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-2xl bg-violet-500/15 grid place-items-center text-lg shrink-0">🔐</div><div className="flex-1 min-w-0"><div className="font-bold text-violet-200">${usd(d.amount)}</div><div className="text-[11px] text-gray-500 truncate">{d.desc || `#${id}`}</div></div><span className="text-[11px] bg-gray-800 px-2.5 py-1 rounded-full shrink-0">{ST[d.status]}</span></div><div className="text-[11px] text-gray-500">buyer {fmt(d.buyer)} → seller {fmt(d.seller)}</div>
    {d.status === 0 && (isBuyer || isSeller) && <div className="flex gap-2 pt-1">{isBuyer && <button onClick={() => write("release", [id])} disabled={busy} className="flex-1 py-2 bg-violet-500 text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-40 text-sm">{busy ? "…" : "Release ✓"}</button>}{isSeller && <button onClick={() => write("refund", [id])} disabled={busy} className="flex-1 py-2 bg-gray-700 text-gray-200 font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">{busy ? "…" : "Refund ↩"}</button>}</div>}</div>);
}
export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<string>("new"); const [form, setForm] = useState({ seller: "", desc: "", amount: "" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if (!isSuccess) return; reset(); setForm({ seller: "", desc: "", amount: "" }); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming; const n = total !== undefined ? Number(total) : 0;
  const write = (fn: string, args: any[]) => writeContract({ address: ADDR, abi: ABI, functionName: fn as any, args });
  return (<div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-[#0a0a0a]/80 border-b border-gray-800/80 px-5 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 grid place-items-center text-xl shadow-lg shadow-violet-500/30">🔐</span><div className="leading-tight"><div className="text-[15px] font-bold text-violet-100" style={{ fontFamily: FONT }}>Arc Escrowpay</div><div className="text-[10px] text-gray-500" style={{ fontFamily: FONT }}>Escrow payments</div></div></div>
        <ConnectButton />
      </header>
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-10 space-y-7">
        <div className="text-center space-y-2"><h1 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-violet-400" style={{ fontFamily: FONT }}>Escrow payments</h1><p className="text-gray-400 text-sm">Hold USDC in escrow and release on delivery — safe two-sided deals.</p></div>
        <div className="flex gap-1 bg-gray-900/60 border border-gray-800 rounded-2xl p-1 w-fit mx-auto">{([["new","New"],["browse","Deals"],["send","Send"]] as const).map(([t, label]) => <button key={t} onClick={() => setTab(t as any)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? "bg-gradient-to-r from-violet-500 to-violet-600 text-white shadow-lg shadow-violet-500/20" : "text-gray-400 hover:text-gray-200"}`}>{label}</button>)}</div>
        {busy && <div className="text-center text-sm text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet…" : "Processing…"}</div>}
        {tab === "browse" && (n > 0 ? <div className="space-y-3">{Array.from({ length: n }, (_, i) => BigInt(n - 1 - i)).map(id => <Row key={id.toString()} id={id} me={address} busy={busy} write={write} />)}</div> : <div className="text-center text-sm text-gray-500 py-10">No deals yet 🔐</div>)}
        {tab === "new" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <input value={form.seller} onChange={e => setForm(f => ({ ...f, seller: e.target.value }))} placeholder="Counterparty (0x…)" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-violet-500" />
          <input value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} placeholder="Description" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500" />
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">$</span><input value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} type="number" placeholder="0.00" className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-8 pr-4 py-3 text-lg font-semibold focus:outline-none focus:border-violet-500" /></div>
          <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.seller as `0x${string}`, form.desc], value: parseEther(form.amount || "0") })} disabled={!isConnected || busy || !isAddress(form.seller) || !(Number(form.amount) > 0)} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-violet-500 to-violet-600 text-white hover:opacity-90 disabled:opacity-40">{busy ? "…" : "Fund deal 🔐"}</button>
        </div>}
        {tab === "send" && <SendPanel heading="Send cross-chain" color="violet" />}
      </main>
      <footer className="border-t border-gray-800 py-5 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}