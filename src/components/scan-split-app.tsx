/**
 * Scan → Split — composition root with staged flow:
 * empty → scanning → confirm-count → review → share (sheet).
 */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import Scan from "@/components/scan";
import { ReconciliationBanner } from "@/components/reconciliation-banner";
import { SettlementBar } from "@/components/settlement-bar";
import { ShareSheet } from "@/components/share-sheet";
import { ReceiptSummarySection } from "@/components/sections/receipt-summary";
import { DinerCountConfirmationSection } from "@/components/sections/diner-count-confirmation";
import { PeopleSection } from "@/components/sections/people";
import { AssignItemsSection } from "@/components/sections/assign-items";
import { ExtraChargesSection } from "@/components/sections/extra-charges";
import { ReceiptsSection } from "@/components/sections/receipts";
import { usePeople } from "@/hooks/use-people";
import { useReceiptItems } from "@/hooks/use-receipt-items";
import { useAssignments } from "@/hooks/use-assignments";
import { useExtraCharges } from "@/hooks/use-extra-charges";
import { useBillSummary } from "@/hooks/use-bill-summary";
import { useShare } from "@/hooks/use-share";
import { useOcrHealth } from "@/hooks/use-ocr-health";
import type { OcrResult, ReceiptViewMode } from "@/lib/types";
import { estimateDinerCount } from "@/lib/diner-estimator";
import { formatCurrency, toPriceNumber } from "@/lib/utils";
import { BTN_PRIMARY, INPUT_CLASS } from "@/lib/constants";

type AppStage = "empty" | "scanning" | "confirm-count" | "review" | "share";

export default function ScanSplitApp() {
  const [stage, setStage] = useState<AppStage>("empty");
  const [autoLoadSample, setAutoLoadSample] = useState(false);
  const [scanError, setScanError] = useState("");
  const [receiptViewMode, setReceiptViewMode] = useState<ReceiptViewMode>("receipts");
  const [scanState, setScanState] = useState({ status: "idle", itemCount: 0 });
  const [chargesExpanded, setChargesExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingEstimate, setPendingEstimate] = useState<number | null>(null);
  const [confirmationKey, setConfirmationKey] = useState(0);
  const confirmationAppliedRef = useRef(false);
  const chargesSectionRef = useRef<HTMLDivElement>(null);

  const peopleHooks = usePeople();
  const receiptHooks = useReceiptItems();
  const assignHooks = useAssignments();
  const shareHooks = useShare();
  // Session monitoring lives above the conditional Scan mount, so it survives
  // navigation, bill resets and repeated scans. A refresh clears it.
  const ocrHealth = useOcrHealth();
  const itemsSubtotal = useMemo(
    () => receiptHooks.items.reduce((sum, item) => sum + toPriceNumber(item.price), 0),
    [receiptHooks.items],
  );
  const extraHooks = useExtraCharges(itemsSubtotal);
  const billSummary = useBillSummary(
    receiptHooks.items,
    peopleHooks.people,
    assignHooks.assignments,
    extraHooks.extraCharges,
  );

  const hasBillContent =
    receiptHooks.items.length > 0 ||
    extraHooks.extraCharges.length > 0 ||
    scanState.status === "done";

  const hasAssignments = Object.keys(assignHooks.assignments).length > 0;

  useEffect(() => {
    if (!hasBillContent || !hasAssignments) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasBillContent, hasAssignments]);

  async function handleScanComplete(scanResult: OcrResult) {
    setScanError("");
    const { items, extraCharges, itemError, itemCount } =
      receiptHooks.handleScanComplete(scanResult);
    assignHooks.resetAssignments();
    extraHooks.setCharges(extraCharges, items.reduce((sum, item) => sum + toPriceNumber(item.price), 0));
    if (itemError) {
      setScanError(itemError);
    }
    setScanState({ status: "done", itemCount });
    setChargesExpanded(false);
    setAutoLoadSample(false);
    setMenuOpen(false);
    confirmationAppliedRef.current = false;
    if (items.length > 0) {
      const guess = estimateDinerCount(items, scanResult.text);
      setPendingEstimate(guess);
      setConfirmationKey((key) => key + 1);
      setStage("confirm-count");
    } else {
      setPendingEstimate(null);
      setStage("review");
    }
  }

  function handleConfirmDinerCount(count: number): boolean {
    if (confirmationAppliedRef.current || pendingEstimate === null) {
      return false;
    }
    if (!peopleHooks.setPeopleCount(count)) {
      return false;
    }
    confirmationAppliedRef.current = true;
    setPendingEstimate(null);
    setStage("review");
    return true;
  }

  function handleStartManual() {
    setScanError("");
    receiptHooks.addAssignItem();
    confirmationAppliedRef.current = false;
    setPendingEstimate(null);
    setAutoLoadSample(false);
    setMenuOpen(false);
    setStage("review");
  }

  function handleResetBill() {
    if (hasBillContent && !window.confirm("Start a new bill? Current split will be lost.")) {
      return;
    }
    setScanError("");
    receiptHooks.handleScanComplete({ text: "", words: [] });
    assignHooks.resetAssignments();
    extraHooks.setCharges([]);
    peopleHooks.setPeopleCount(2);
    setScanState({ status: "idle", itemCount: 0 });
    confirmationAppliedRef.current = false;
    setPendingEstimate(null);
    setChargesExpanded(false);
    setMenuOpen(false);
    setStage("empty");
  }

  function buildShareInput() {
    return {
      receiptSummary: receiptHooks.receiptSummary,
      perPersonSummary: billSummary.perPersonSummary,
      originalReceiptRows: billSummary.originalReceiptRows,
      originalSubtotal: billSummary.originalSubtotal,
      extraChargesTotal: billSummary.extraChargesTotal,
      originalTotal: billSummary.originalTotal,
      receiptViewMode,
    };
  }

  const assignedCount = receiptHooks.items.length - billSummary.unassignedCount;
  const title =
    receiptHooks.receiptSummary.restaurantName &&
    receiptHooks.receiptSummary.restaurantName !== "-"
      ? receiptHooks.receiptSummary.restaurantName
      : "Scan → Split";

  // Persistent session warning, shown in every stage while the session is degraded.
  const ocrWarning = ocrHealth.warning ? (
    <div
      role="alert"
      className={
        ocrHealth.warning.kind === "incident"
          ? "rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          : "rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
      }
    >
      <p className="font-semibold">{ocrHealth.warning.title}</p>
      <p className="mt-1">{ocrHealth.warning.message}</p>
    </div>
  ) : null;

  if (stage === "empty") {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-3xl flex-col justify-between bg-slate-50 px-4 py-6 lg:max-w-5xl lg:flex-row lg:items-center lg:gap-10 lg:px-8">
        <div className="space-y-4 lg:flex-1">
          <p className="text-sm font-semibold tracking-wide text-teal-700">Scan → Split</p>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
            Split any bill in under a minute.
          </h1>
          <p className="max-w-md text-base text-slate-600">
            Snap the receipt. Tap who had what. Share the totals.
          </p>
          {ocrWarning}
        </div>
        <div className="mt-10 space-y-3 lg:mt-0 lg:w-80">
          <button
            type="button"
            onClick={() => {
              setAutoLoadSample(false);
              setStage("scanning");
            }}
            className="flex min-h-14 w-full items-center justify-center rounded-md bg-teal-600 px-4 py-3 text-base font-semibold text-white hover:bg-teal-500"
          >
            Scan a receipt
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoLoadSample(true);
              setStage("scanning");
            }}
            className="flex min-h-14 w-full items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-3 text-base font-semibold text-slate-800 hover:bg-slate-50"
          >
            Try a sample receipt
          </button>
          <button
            type="button"
            onClick={handleStartManual}
            className="w-full text-center text-sm font-medium text-teal-700 hover:underline"
          >
            Or enter items manually
          </button>
        </div>
      </main>
    );
  }

  if (stage === "scanning") {
    return (
      <main className="mx-auto max-w-3xl space-y-4 bg-slate-50 p-4">
        <p className="text-xs font-medium text-slate-500">1 / 3 Scan</p>
        {ocrWarning}
        <Scan
          onScanComplete={handleScanComplete}
          onStartManual={handleStartManual}
          autoLoadSample={autoLoadSample}
          onCancel={() => {
            setAutoLoadSample(false);
            if (pendingEstimate !== null) {
              setStage("confirm-count");
            } else {
              setStage(hasBillContent ? "review" : "empty");
            }
          }}
          onCloudFallback={ocrHealth.recordCloudFallback}
          onCloudSuccess={ocrHealth.recordCloudSuccess}
          onCloudError={ocrHealth.recordCloudError}
        />
      </main>
    );
  }

  if (stage === "confirm-count" && pendingEstimate !== null) {
    return (
      <main className="min-h-[100dvh] bg-slate-50 pb-8">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-bold text-slate-900">{title}</h1>
              {receiptHooks.receiptSummary.date &&
              receiptHooks.receiptSummary.date !== "-" ? (
                <p className="text-sm text-slate-500">{receiptHooks.receiptSummary.date}</p>
              ) : null}
              <nav className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-slate-500">
                <button
                  type="button"
                  className="hover:text-teal-700"
                  onClick={() => {
                    setMenuOpen(false);
                    setStage("scanning");
                  }}
                >
                  1 Scan
                </button>
                <span aria-hidden>&gt;</span>
                <span className="text-teal-700">Confirm count</span>
              </nav>
            </div>
            <div className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Menu
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 rounded-md border border-slate-200 bg-white py-1 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => {
                      setAutoLoadSample(false);
                      setMenuOpen(false);
                      setStage("scanning");
                    }}
                  >
                    New scan
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                    onClick={handleResetBill}
                  >
                    Start new bill
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
          {ocrWarning}
          <DinerCountConfirmationSection
            key={confirmationKey}
            estimatedCount={pendingEstimate}
            itemCount={receiptHooks.items.length}
            onConfirmCount={handleConfirmDinerCount}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-slate-50 pb-28 lg:pb-8">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-slate-900">{title}</h1>
            {receiptHooks.receiptSummary.date &&
            receiptHooks.receiptSummary.date !== "-" ? (
              <p className="text-sm text-slate-500">{receiptHooks.receiptSummary.date}</p>
            ) : null}
            <nav className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-slate-500">
              <button
                type="button"
                className="hover:text-teal-700"
                onClick={() => {
                  setMenuOpen(false);
                  setStage("scanning");
                }}
              >
                1 Scan
              </button>
              <span aria-hidden>&gt;</span>
              <span className="text-teal-700">2 Assign</span>
              <span aria-hidden>&gt;</span>
              <button type="button" className="hover:text-teal-700" onClick={() => setStage("share")}>
                3 Share
              </button>
            </nav>
          </div>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Menu
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 rounded-md border border-slate-200 bg-white py-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => {
                    setAutoLoadSample(false);
                    setMenuOpen(false);
                    setStage("scanning");
                  }}
                >
                  New scan
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                  onClick={handleResetBill}
                >
                  Start new bill
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.9fr)]">
        <div className="min-w-0 space-y-4">
          {ocrWarning}
          <ReconciliationBanner
            itemsSubtotal={billSummary.itemsSubtotal}
            extraChargesTotal={billSummary.extraChargesTotal}
            grandTotal={billSummary.grandTotal}
            receiptTotal={receiptHooks.receiptSummary.totalAmountPaid}
            onUseReceiptTotal={() =>
              extraHooks.applyReceiptTotalAdjustment(
                receiptHooks.receiptSummary.totalAmountPaid,
                billSummary.itemsSubtotal,
              )
            }
            onFixCharges={() => {
              setChargesExpanded(true);
              chargesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />

          {scanError ? (
            <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-700">{scanError}</p>
              {receiptHooks.ocrText.trim() ? (
                <details>
                  <summary className="cursor-pointer text-sm font-medium underline">
                    Show raw OCR text
                  </summary>
                  <textarea
                    aria-label="Raw OCR text"
                    className={INPUT_CLASS}
                    rows={8}
                    readOnly
                    value={receiptHooks.ocrText}
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </details>
              ) : (
                <p className="text-sm text-slate-600">The OCR engine returned no text.</p>
              )}
            </div>
          ) : null}

          <details className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">
              Receipt details
            </summary>
            <div className="mt-3">
              <ReceiptSummarySection
                receiptSummary={receiptHooks.receiptSummary}
                onSummaryChange={(patch) =>
                  receiptHooks.setReceiptSummary((current) => ({ ...current, ...patch }))
                }
              />
            </div>
          </details>

          <div className="min-w-0">
            <PeopleSection
              people={peopleHooks.people}
              newPersonName={peopleHooks.newPersonName}
              onNewPersonNameChange={peopleHooks.setNewPersonName}
              onAddPerson={peopleHooks.addPerson}
              onRenamePerson={peopleHooks.renamePerson}
              onDeletePerson={(personId) => {
                peopleHooks.deletePerson(personId);
                assignHooks.removePersonAssignments(personId);
                assignHooks.cleanupPersonEditState(personId);
              }}
            />
          </div>

          <AssignItemsSection
            items={receiptHooks.items}
            people={peopleHooks.people}
            assignments={assignHooks.assignments}
            unassignedCount={billSummary.unassignedCount}
            viewMode={assignHooks.viewMode}
            onSetViewMode={assignHooks.setViewMode}
            onTogglePersonOnItem={assignHooks.togglePersonOnItem}
            onAssignAllPeopleToItem={(itemId) =>
              assignHooks.assignAllPeopleToItem(itemId, peopleHooks.people)
            }
            onSplitUnassignedEqually={() =>
              assignHooks.splitUnassignedEqually(receiptHooks.items, peopleHooks.people)
            }
            onRenameItem={receiptHooks.renameItem}
            onUpdateItemPrice={receiptHooks.updateItemPrice}
            onFinalizeItemPrice={receiptHooks.finalizeItemPrice}
            onDeleteItem={(itemId) => {
              receiptHooks.deleteItem(itemId);
              assignHooks.removeAssignment(itemId);
            }}
            onAddAssignItem={receiptHooks.addAssignItem}
            peopleEditMode={assignHooks.peopleEditMode}
            peopleDraftItems={assignHooks.peopleDraftItems}
            onEnterPeopleEdit={assignHooks.enterPeopleEdit}
            onToggleDraftItem={assignHooks.toggleDraftItem}
            onSavePeopleEdit={assignHooks.savePeopleEdit}
            onCancelPeopleEdit={assignHooks.cancelPeopleEdit}
          />

          <div ref={chargesSectionRef} className="min-w-0">
            <ExtraChargesSection
              extraCharges={extraHooks.extraCharges}
              itemsSubtotal={billSummary.itemsSubtotal}
              extraChargesTotal={billSummary.extraChargesTotal}
              receiptComputedTotal={billSummary.grandTotal}
              expanded={chargesExpanded}
              onToggleExpanded={() => setChargesExpanded((value) => !value)}
              onUpdateExtraCharge={extraHooks.updateExtraCharge}
              onDeleteExtraCharge={extraHooks.deleteExtraCharge}
              onAddExtraCharge={extraHooks.addExtraCharge}
            />
          </div>

          <details className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">
              Detailed receipts
            </summary>
            <div className="mt-3">
              <ReceiptsSection
                receiptViewMode={receiptViewMode}
                onSetReceiptViewMode={setReceiptViewMode}
                receiptSummary={receiptHooks.receiptSummary}
                perPersonSummary={billSummary.perPersonSummary}
                originalReceiptRows={billSummary.originalReceiptRows}
                originalSubtotal={billSummary.originalSubtotal}
                extraChargesTotal={billSummary.extraChargesTotal}
                originalTotal={billSummary.originalTotal}
                onShareWhatsApp={() => shareHooks.handleShareWhatsApp(buildShareInput())}
                onCopyText={() => shareHooks.handleCopyText(buildShareInput())}
                copyToast={shareHooks.copyToast}
              />
            </div>
          </details>

          <p className="text-sm font-semibold tabular-nums text-slate-900 lg:hidden">
            Grand Total: {formatCurrency(billSummary.grandTotal)}
          </p>
        </div>

        <div className="hidden min-w-0 space-y-4 lg:block">
          <SettlementBar
            variant="desktop"
            perPersonSummary={billSummary.perPersonSummary}
            assignedCount={assignedCount}
            itemCount={receiptHooks.items.length}
            onReviewShare={() => setStage("share")}
          />
          <ReconciliationBanner
            itemsSubtotal={billSummary.itemsSubtotal}
            extraChargesTotal={billSummary.extraChargesTotal}
            grandTotal={billSummary.grandTotal}
            receiptTotal={receiptHooks.receiptSummary.totalAmountPaid}
            onUseReceiptTotal={() =>
              extraHooks.applyReceiptTotalAdjustment(
                receiptHooks.receiptSummary.totalAmountPaid,
                billSummary.itemsSubtotal,
              )
            }
            onFixCharges={() => {
              setChargesExpanded(true);
              chargesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => shareHooks.handleShareWhatsApp(buildShareInput())}
              className={BTN_PRIMARY}
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => shareHooks.handleCopyText(buildShareInput())}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {shareHooks.copyToast ? "Copied" : "Copy"}
            </button>
          </div>
          <ReceiptsSection
            receiptViewMode={receiptViewMode}
            onSetReceiptViewMode={setReceiptViewMode}
            receiptSummary={receiptHooks.receiptSummary}
            perPersonSummary={billSummary.perPersonSummary}
            originalReceiptRows={billSummary.originalReceiptRows}
            originalSubtotal={billSummary.originalSubtotal}
            extraChargesTotal={billSummary.extraChargesTotal}
            originalTotal={billSummary.originalTotal}
            onShareWhatsApp={() => shareHooks.handleShareWhatsApp(buildShareInput())}
            onCopyText={() => shareHooks.handleCopyText(buildShareInput())}
            copyToast={shareHooks.copyToast}
          />
        </div>
      </div>

      <SettlementBar
        variant="mobile"
        perPersonSummary={billSummary.perPersonSummary}
        assignedCount={assignedCount}
        itemCount={receiptHooks.items.length}
        onReviewShare={() => setStage("share")}
      />

      <ShareSheet
        open={stage === "share"}
        onClose={() => setStage("review")}
        receiptSummary={receiptHooks.receiptSummary}
        perPersonSummary={billSummary.perPersonSummary}
        grandTotal={billSummary.grandTotal}
        receiptTotal={receiptHooks.receiptSummary.totalAmountPaid}
        onShareWhatsApp={() => shareHooks.handleShareWhatsApp(buildShareInput())}
        onCopyText={() => shareHooks.handleCopyText(buildShareInput())}
        copyToast={shareHooks.copyToast}
        buildShareInput={buildShareInput}
        receiptViewMode={receiptViewMode}
        onSetReceiptViewMode={setReceiptViewMode}
      />
    </main>
  );
}
