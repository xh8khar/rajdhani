"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type { Booking, BookingMutationResult, BookingStatus } from "@/lib/types";
import { errorMessage, formatCurrency, formatDateTime, toInputValue } from "@/lib/utils";
import Modal from "./Modal";
import { Field, inputClass } from "./form";
import { IconAlert } from "./icons";

interface FormState {
  roomNumber: string;
  customerName: string;
  idNumber: string;
  phoneNumber: string;
  relation: string;
  address: string;
  companion: string;
  roomCharge: string;
  checkInTime: string;
  checkOutTime: string;
  status: BookingStatus;
}

function fromBooking(booking: Booking): FormState {
  return {
    roomNumber: booking.roomNumber,
    customerName: booking.customerName,
    idNumber: booking.idNumber,
    phoneNumber: booking.phoneNumber,
    relation: booking.relation,
    address: booking.address,
    companion: booking.companion,
    roomCharge: booking.roomCharge ? String(booking.roomCharge) : "",
    checkInTime: toInputValue(booking.checkInTime),
    checkOutTime: toInputValue(booking.checkOutTime),
    status: booking.status,
  };
}

const FIELD_LABELS: Record<string, string> = {
  roomNumber: "Room",
  customerName: "Customer",
  idNumber: "ID Number",
  phoneNumber: "Phone",
  address: "Address",
  relation: "Relation",
  companion: "Companion",
  roomCharge: "Room Charge",
  checkInTime: "Check-in",
  checkOutTime: "Check-out",
  status: "Status",
};

const DATE_FIELDS = new Set(["checkInTime", "checkOutTime"]);

function displayValue(field: string, value: string | null): string {
  if (!value) return field === "roomCharge" ? formatCurrency(0) : "—";
  if (DATE_FIELDS.has(field)) return formatDateTime(value);
  if (field === "roomCharge") return formatCurrency(Number(value));
  return value;
}

interface EditBookingModalProps {
  booking: Booking | null;
  onClose: () => void;
  onSuccess: (result: BookingMutationResult) => void;
}

export default function EditBookingModal({
  booking,
  onClose,
  onSuccess,
}: EditBookingModalProps) {
  const [form, setForm] = useState<FormState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (booking) {
      setForm(fromBooking(booking));
      setError(null);
    } else {
      setForm(null);
    }
  }, [booking]);

  if (!booking || !form) return null;

  const update =
    (key: keyof FormState) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((previous) =>
        previous ? { ...previous, [key]: event.target.value } : previous,
      );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !booking) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        ...form,
        checkInTime: form.checkInTime
          ? new Date(form.checkInTime).toISOString()
          : "",
        checkOutTime: form.checkOutTime
          ? new Date(form.checkOutTime).toISOString()
          : null,
      };
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Update failed");
      onSuccess(json as BookingMutationResult);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  const history = [...booking.history].reverse();
  const checkedIn = booking.status === "checked-in";

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title={`Booking — Room ${booking.roomNumber}`}
      subtitle="Modify guest details. Every change is recorded in the audit log."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-booking-form"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Save Changes"}
          </button>
        </>
      }
    >
      <form id="edit-booking-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              checkedIn
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                checkedIn ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            {checkedIn ? "Stayed In" : "Checked Out"}
          </span>
          <span className="text-xs text-slate-500">
            Created {formatDateTime(booking.createdAt)}
          </span>
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <IconAlert className="mt-0.5 shrink-0" width={16} height={16} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-4">
            <Field label="Customer Name" htmlFor="edit-customerName" required>
              <input
                id="edit-customerName"
                value={form.customerName}
                onChange={update("customerName")}
                required
                className={inputClass}
              />
            </Field>
            <Field label="Companion" htmlFor="edit-companion">
              <input
                id="edit-companion"
                value={form.companion}
                onChange={update("companion")}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="space-y-4">
            <Field label="Room Number" htmlFor="edit-roomNumber" required>
              <input
                id="edit-roomNumber"
                value={form.roomNumber}
                onChange={update("roomNumber")}
                required
                className={inputClass}
              />
            </Field>
            <Field label="Relation" htmlFor="edit-relation" required>
              <input
                id="edit-relation"
                value={form.relation}
                onChange={update("relation")}
                required
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="ID Number" htmlFor="edit-idNumber" required>
            <input
              id="edit-idNumber"
              value={form.idNumber}
              onChange={update("idNumber")}
              required
              className={inputClass}
            />
          </Field>
          <Field label="Phone Number" htmlFor="edit-phoneNumber" required>
            <input
              id="edit-phoneNumber"
              type="tel"
              value={form.phoneNumber}
              onChange={update("phoneNumber")}
              required
              className={inputClass}
            />
          </Field>
          <Field label="Room Charge (Rs.)" htmlFor="edit-roomCharge">
            <input
              id="edit-roomCharge"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.roomCharge}
              onChange={update("roomCharge")}
              className={inputClass}
            />
          </Field>
          <Field label="Check-In Time" htmlFor="edit-checkInTime" required>
            <input
              id="edit-checkInTime"
              type="datetime-local"
              value={form.checkInTime}
              onChange={update("checkInTime")}
              required
              className={inputClass}
            />
          </Field>
          <Field label="Check-Out Time" htmlFor="edit-checkOutTime">
            <input
              id="edit-checkOutTime"
              type="datetime-local"
              value={form.checkOutTime}
              onChange={update("checkOutTime")}
              className={inputClass}
            />
          </Field>
          <Field label="Status" htmlFor="edit-status">
            <select
              id="edit-status"
              value={form.status}
              onChange={update("status")}
              className={inputClass}
            >
              <option value="checked-in">Stayed In</option>
              <option value="checked-out">Checked Out</option>
            </select>
          </Field>
        </div>

        <Field label="Address" htmlFor="edit-address">
          <textarea
            id="edit-address"
            value={form.address}
            onChange={update("address")}
            rows={2}
            className={inputClass}
          />
        </Field>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="mb-3 text-sm font-semibold text-slate-700">
            Audit log
          </p>
          <ol className="space-y-3">
            {history.map((entry, index) => (
              <li key={`${entry.at}-${index}`} className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {entry.action}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(entry.at)}
                    </span>
                  </div>
                  {entry.note ? (
                    <p className="mt-0.5 text-sm text-slate-600">{entry.note}</p>
                  ) : null}
                  {entry.changes && entry.changes.length > 0 ? (
                    <ul className="mt-1 space-y-0.5">
                      {entry.changes.map((change, changeIndex) => (
                        <li
                          key={`${change.field}-${changeIndex}`}
                          className="text-xs text-slate-600"
                        >
                          <span className="font-medium text-slate-700">
                            {FIELD_LABELS[change.field] ?? change.field}:
                          </span>{" "}
                          <span className="text-rose-600 line-through decoration-rose-300">
                            {displayValue(change.field, change.from)}
                          </span>{" "}
                          <span className="text-slate-400">→</span>{" "}
                          <span className="text-emerald-700">
                            {displayValue(change.field, change.to)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </form>
    </Modal>
  );
}
