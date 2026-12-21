"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type { BookingMutationResult, RoomInfo } from "@/lib/types";
import { errorMessage, toInputValue } from "@/lib/utils";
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
}

function initialState(): FormState {
  return {
    roomNumber: "",
    customerName: "",
    idNumber: "",
    phoneNumber: "",
    relation: "",
    address: "",
    companion: "",
    roomCharge: "",
    checkInTime: toInputValue(new Date().toISOString()),
    checkOutTime: "",
  };
}

interface BookingFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (result: BookingMutationResult) => void;
  rooms: RoomInfo[];
}

export default function BookingFormModal({
  open,
  onClose,
  onSuccess,
  rooms,
}: BookingFormModalProps) {
  const [form, setForm] = useState<FormState>(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initialState());
      setError(null);
    }
  }, [open]);

  const availableRooms = rooms.filter((room) => !room.occupied);
  const selectedRoom = rooms.find((room) => room.roomNumber === form.roomNumber);
  const selectedOccupied = Boolean(selectedRoom?.occupied);

  const update =
    (key: keyof FormState) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((previous) => ({ ...previous, [key]: event.target.value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
          : "",
      };
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Check-in failed");
      onSuccess(json as BookingMutationResult);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Check-In"
      subtitle="Record guest details and assign a room."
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
            form="checkin-form"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Check In"}
          </button>
        </>
      }
    >
      <form id="checkin-form" onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <IconAlert className="mt-0.5 shrink-0" width={16} height={16} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Room Number" htmlFor="roomNumber" required>
            <input
              id="roomNumber"
              list="room-options"
              value={form.roomNumber}
              onChange={update("roomNumber")}
              required
              placeholder="e.g. 101"
              autoComplete="off"
              className={inputClass}
            />
            <datalist id="room-options">
              {rooms.map((room) => (
                <option key={room.roomNumber} value={room.roomNumber}>
                  {room.occupied ? "Occupied" : "Available"}
                </option>
              ))}
            </datalist>
          </Field>

          <div className="space-y-4">
            <Field label="Customer Name" htmlFor="customerName" required>
              <input
                id="customerName"
                value={form.customerName}
                onChange={update("customerName")}
                required
                placeholder="Full name"
                className={inputClass}
              />
            </Field>

            <Field label="Companion" htmlFor="companion">
              <input
                id="companion"
                value={form.companion}
                onChange={update("companion")}
                placeholder="Names of accompanying guests (optional)"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="space-y-4">
            <Field label="ID Number" htmlFor="idNumber" required>
              <input
                id="idNumber"
                value={form.idNumber}
                onChange={update("idNumber")}
                required
                placeholder="Citizenship / Passport / License"
                className={inputClass}
              />
            </Field>

            <Field label="Phone Number" htmlFor="phoneNumber" required>
              <input
                id="phoneNumber"
                type="tel"
                value={form.phoneNumber}
                onChange={update("phoneNumber")}
                required
                placeholder="98XXXXXXXX"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Relation" htmlFor="relation" required>
            <input
              id="relation"
              value={form.relation}
              onChange={update("relation")}
              required
              placeholder="e.g. Self, Father, Wife, Friend"
              className={inputClass}
            />
          </Field>

          <Field
            label="Room Charge (Rs.)"
            htmlFor="roomCharge"
            hint="Amount charged for this stay. Used for daily income totals."
          >
            <input
              id="roomCharge"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.roomCharge}
              onChange={update("roomCharge")}
              placeholder="e.g. 2500"
              className={inputClass}
            />
          </Field>

          <Field label="Check-In Time" htmlFor="checkInTime" required>
            <input
              id="checkInTime"
              type="datetime-local"
              value={form.checkInTime}
              onChange={update("checkInTime")}
              required
              className={inputClass}
            />
          </Field>

          <Field
            label="Check-Out Time"
            htmlFor="checkOutTime"
            hint="Optional. Leave empty until the guest checks out."
          >
            <input
              id="checkOutTime"
              type="datetime-local"
              value={form.checkOutTime}
              onChange={update("checkOutTime")}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Address" htmlFor="address">
          <textarea
            id="address"
            value={form.address}
            onChange={update("address")}
            rows={2}
            placeholder="Permanent / current address"
            className={inputClass}
          />
        </Field>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">
            Available rooms
          </p>
          {availableRooms.length === 0 ? (
            <p className="text-xs text-rose-600">All rooms are occupied.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {availableRooms.map((room) => {
                const active = form.roomNumber === room.roomNumber;
                return (
                  <button
                    type="button"
                    key={room.roomNumber}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        roomNumber: room.roomNumber,
                      }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-indigo-500 bg-indigo-600 text-white"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300"
                    }`}
                  >
                    {room.roomNumber}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectedOccupied ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <IconAlert className="mt-0.5 shrink-0" width={16} height={16} />
            <span>
              Room {form.roomNumber} is currently occupied. Pick an available
              room or check out the current guest first.
            </span>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
