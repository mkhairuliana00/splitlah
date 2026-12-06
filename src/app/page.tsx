import ScanSplitApp from "@/components/scan-split-app";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <section className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Scan &amp; Split</h1>
        <p className="text-sm text-slate-600 md:text-base">
          Upload a receipt image, extract items with OCR, then split costs across friends.
        </p>
        {/* Client app with OCR and split logic */}
        <ScanSplitApp />
      </section>
    </main>
  );
}
