"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import type { CheckoutAddress } from "@/lib/checkout";
import type { AddressRow } from "@/lib/supabase/types";

const EMPTY_FORM = {
  label: "Home",
  name: "",
  phone: "",
  line1: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
};

export function SavedAddressManager({
  onSelect,
}: {
  onSelect: (address: CheckoutAddress) => void;
}) {
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch("/api/addresses")
      .then(async (response) => {
        const data = (await response.json()) as {
          addresses?: AddressRow[];
          error?: string;
        };
        if (!response.ok) {
          setError(data.error ?? "Sign in to save addresses.");
          return;
        }
        setAddresses(data.addresses ?? []);
      })
      .catch(() => setError("Unable to load saved addresses."));
  }, []);

  const selectAddress = (address: AddressRow) => {
    setSelectedId(address.id);
    setForm({
      label: address.label,
      name: address.name,
      phone: address.phone,
      line1: address.line1,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      is_default: address.is_default,
    });
    onSelect({
      fullName: address.name,
      phone: address.phone,
      line: address.line1,
      city: address.city,
      state: address.state,
      pin: address.pincode,
    });
  };

  const saveAddress = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        selectedId ? `/api/addresses/${selectedId}` : "/api/addresses",
        {
          method: selectedId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = (await response.json()) as {
        address?: AddressRow;
        error?: string;
      };
      if (!response.ok || !data.address) {
        throw new Error(data.error ?? "Unable to save address.");
      }
      setAddresses((current) => {
        const next = current.filter((item) => item.id !== data.address?.id);
        return [data.address as AddressRow, ...next];
      });
      setSelectedId(data.address.id);
      setForm({
        label: data.address.label,
        name: data.address.name,
        phone: data.address.phone,
        line1: data.address.line1,
        city: data.address.city,
        state: data.address.state,
        pincode: data.address.pincode,
        is_default: data.address.is_default,
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save address."
      );
    } finally {
      setLoading(false);
    }
  };

  const deleteAddress = async () => {
    if (!selectedId) return;
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(`/api/addresses/${selectedId}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to delete address.");
      }
      setAddresses((current) =>
        current.filter((item) => item.id !== selectedId)
      );
      setSelectedId(null);
      setForm(EMPTY_FORM);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete address."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="clay p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
      <h2 className="font-headline text-headline-sm text-on-surface">
        Saved Addresses
      </h2>
      {addresses.length > 0 && (
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-on-surface">
            Choose an address
          </span>
          <select
            value={selectedId ?? ""}
            onChange={(event) => {
              const address = addresses.find(
                (item) => item.id === event.target.value
              );
              if (address) selectAddress(address);
            }}
            className="clay-inset w-full px-gutter-md py-gutter-sm"
          >
            <option value="">Select saved address</option>
            {addresses.map((address) => (
              <option key={address.id} value={address.id}>
                {address.label} — {address.name}, {address.pincode}
              </option>
            ))}
          </select>
        </label>
      )}

      <form
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm"
        onSubmit={saveAddress}
      >
        <input
          value={form.label}
          onChange={(event) => setForm({ ...form, label: event.target.value })}
          placeholder="Label"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          placeholder="Full name"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.phone}
          onChange={(event) => setForm({ ...form, phone: event.target.value })}
          placeholder="Phone"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.line1}
          onChange={(event) => setForm({ ...form, line1: event.target.value })}
          placeholder="Address line"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.city}
          onChange={(event) => setForm({ ...form, city: event.target.value })}
          placeholder="City"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.state}
          onChange={(event) => setForm({ ...form, state: event.target.value })}
          placeholder="State"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <input
          value={form.pincode}
          onChange={(event) =>
            setForm({ ...form, pincode: event.target.value })
          }
          placeholder="6-digit PIN code"
          required
          className="clay-inset px-gutter-md py-gutter-sm"
        />
        <label className="flex items-center gap-gutter-xs font-body text-body-sm">
          <input
            type="checkbox"
            checked={form.is_default}
            onChange={(event) =>
              setForm({ ...form, is_default: event.target.checked })
            }
          />
          Make default
        </label>
        <div className="md:col-span-2 flex flex-wrap gap-gutter-sm">
          <Button type="submit" variant="primary" size="sm" disabled={loading}>
            {selectedId ? "Update Address" : "Save Address"}
          </Button>
          {selectedId && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={deleteAddress}
            >
              Delete
            </Button>
          )}
        </div>
      </form>
      {error && (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      )}
    </section>
  );
}
