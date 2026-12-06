/**
 * Scan → Split — thin orchestrator.
 *
 * High-level state (receipt text, parsed items, people, assignments,
 * extra charges, share) lives in extracted hooks. All rendered
 * sections are extracted components:
 *
 *   <ReceiptSummarySection />  → editable restaurant, date, total paid
 *   <PeopleSection />          → add/rename/delete participants
 *   <AssignItemsSection />     → dual-view item↔person assignment
 *   <ExtraChargesSection />    → tax/service/other charges
 *   <ReceiptsSection />        → personalized / consolidated / original
 *
 * The main component is now ~200 lines of wiring + the scan/parse screen.
 */

"use client";

import { useState } from "react";

import Scan, { type ScanResult } from "@/components/scan";
import {
  ReceiptSummarySection,
} from "@/components/sections/receipt-summary";
import { PeopleSection } from "@/components/sections/people";
import { AssignItemsSection } from "@/components/sections/assign-items";
import { ExtraChargesSection } from "@/components/sections/extra-charges";
import { ReceiptsSection } from "@/components/sections/receipts";
import {
  usePeople,
} from "@/hooks/use-people";
import {
  useReceiptItems,
} from "@/hooks/use-receipt-items";
import {
  useAssignments,
} from "@/hooks/use-assignments";
import {
  useExtraCharges,
} from "@/hooks/use-extra-charges";
import {
  useBillSummary,
} from "@/hooks/use-bill-summary";
import {
  useShare,
} from "@/hooks/use-share";
import type { ReceiptViewMode } from "@/lib/types";
import { estimateDinerCount } from "@/lib/diner-estimator";
import { toPriceNumber } from "@/lib/utils";
import { CARD_CLASS, BTN_PRIMARY, CURRENCY, INPUT_CLASS } from "@/lib/constants";

export default function ScanSplitApp() {
  const [scanView, setScanView] = useState(false);
  const [autoLoadSample, setAutoLoadSample] = useState(false);
  const [scanError, setScanError] = useState("");
  const [receiptViewMode, setReceiptViewMode] = useState<ReceiptViewMode>("receipts");
  const [scanState, setScanState] = useState({ status: "idle", itemCount: 0 });

  // ── Extracted hooks (Phase 2) ───────────────────────────────────────────
  const peopleHooks = usePeople();
  const receiptHooks = useReceiptItems();
  const assignHooks = useAssignments();
  const shareHooks = useShare();
  const extraHooks = useExtraCharges(
    receiptHooks.items.reduce((sum, item) => sum + toPriceNumber(item.price), 0),
  );
  const billSummary = useBillSummary(
    receiptHooks.items,
    peopleHooks.people,
    assignHooks.assignments,
    extraHooks.extraCharges,
  );

  // ── Scan / parse flow ──────────────────────────────────────────────────
  async function handleScanComplete(scanResult: ScanResult) {
    setScanError("");
    const { items, extraCharges, itemError, itemCount } =
      receiptHooks.handleScanComplete(scanResult);
    assignHooks.resetAssignments();
    extraHooks.setCharges(extraCharges);
    if (items.length > 0) {
      peopleHooks.setPeopleCount(estimateDinerCount(items));
    }
    if (itemError) {
      setScanError(itemError);
    }
    setScanState({ status: "done", itemCount });
    setScanView(false);
  }

  function handleStartManual() {
    setScanError("");
    receiptHooks.addAssignItem();
    setScanView(false);
  }

  function handleResetBill() {
    setScanError("");
    receiptHooks.handleScanComplete({ text: "", words: [] });
    assignHooks.resetAssignments();
    extraHooks.setCharges([]);
    peopleHooks.setPeopleCount(2);
    setScanState({ status: "idle", itemCount: 0 });
  }

  // ── Share text input ────────────────────────────────────────────────────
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

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-2xl font-bold text-slate-900">Scan → Split</h1>
      <p className="text-sm text-slate-500">
        Scan a receipt, add people, assign items, share.
      </p>

      {/* ── Scan / parse screen ───────────────────────────────────────────── */}
      {scanView ? (
        <section className={CARD_CLASS}>
          <Scan
            onScanComplete={handleScanComplete}
            onStartManual={handleStartManual}
            autoLoadSample={autoLoadSample}
          />
        </section>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoLoadSample(false);
              setScanView(true);
            }}
            className={BTN_PRIMARY}
          >
            {scanState.status === "done"
              ? `New Scan (last had ${scanState.itemCount} items)`
              : "Start Scan"}
          </button>
          {scanState.status === "idle" && receiptHooks.items.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setAutoLoadSample(true);
                setScanView(true);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Try Sample Receipt
            </button>
          )}
          {(receiptHooks.items.length > 0 ||
            extraHooks.extraCharges.length > 0 ||
            scanState.status === "done") && (
            <button
              type="button"
              onClick={handleResetBill}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Start New Bill
            </button>
          )}
        </div>
      )}

      {scanError && !scanView ? (
        <div className="space-y-2">
          <p className="text-sm text-red-600">{scanError}</p>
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

      {billSummary.perPersonSummary.length > 0 && (
        <div className="space-y-4">
          <ReceiptSummarySection
            receiptSummary={receiptHooks.receiptSummary}
            onSummaryChange={(patch) =>
              receiptHooks.setReceiptSummary((current) => ({ ...current, ...patch }))
            }
          />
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
          <AssignItemsSection
            items={receiptHooks.items}
            people={peopleHooks.people}
            assignments={assignHooks.assignments}
            viewMode={assignHooks.viewMode}
            onSetViewMode={assignHooks.setViewMode}
            onAssignItem={assignHooks.assignItem}
            onRenameItem={receiptHooks.renameItem}
            onUpdateItemPrice={receiptHooks.updateItemPrice}
            onFinalizeItemPrice={receiptHooks.finalizeItemPrice}
            onDeleteItem={(itemId) => {
              receiptHooks.deleteItem(itemId);
              assignHooks.removeAssignment(itemId);
            }}
            onAddAssignItem={receiptHooks.addAssignItem}
            onSplitItem={receiptHooks.splitItem}
            peopleEditMode={assignHooks.peopleEditMode}
            peopleDraftItems={assignHooks.peopleDraftItems}
            onEnterPeopleEdit={assignHooks.enterPeopleEdit}
            onToggleDraftItem={assignHooks.toggleDraftItem}
            onSavePeopleEdit={assignHooks.savePeopleEdit}
            onCancelPeopleEdit={assignHooks.cancelPeopleEdit}
          />
          <ExtraChargesSection
            extraCharges={extraHooks.extraCharges}
            itemsSubtotal={billSummary.itemsSubtotal}
            extraChargesTotal={billSummary.extraChargesTotal}
            receiptComputedTotal={billSummary.grandTotal}
            onUpdateExtraCharge={extraHooks.updateExtraCharge}
            onDeleteExtraCharge={extraHooks.deleteExtraCharge}
            onAddExtraCharge={extraHooks.addExtraCharge}
          />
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
          <div className="space-y-1 border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
            <p>Grand Total: {CURRENCY} {billSummary.grandTotal.toFixed(2)}</p>
            {billSummary.unassignedCount > 0 ? (
              <p className="text-amber-600">
                {billSummary.unassignedCount} items unassigned
              </p>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
