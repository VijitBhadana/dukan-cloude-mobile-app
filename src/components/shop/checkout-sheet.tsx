// Placing the order — the app's version of the website's CheckoutFlow
// (frontend/components/checkout-flow.tsx): how you get it, when / where, a note for a
// kitchen, then payment — with the same cash-on-delivery rules.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Info,
  MapPin,
  NotebookPen,
  ShoppingBag,
  Store,
  Truck,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import type { OrderChannel } from '@/lib/api/types';
import { CART_KEY, type CartSummary } from '@/lib/cart';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme/theme-provider';
import { Field, onlyDigits, TextBox } from '../forms/fields';
import { FormError, InfoNote, Sheet } from '../forms/sheet';

type PaymentMethod = 'ONLINE' | 'COD';
type Step = 'channel' | 'details' | 'note' | 'payment' | 'done';

const NOTE_MAX = 300;

const COD_WARNING_TEXT =
  "With Cash on Delivery: if you don't collect a takeaway order in time, or aren't available to accept a delivery, you'll get a warning — a repeat offense suspends your account.";
const BOOKING_COD_WARNING_TEXT =
  "Paying later: if you don't show up on your booking date, you'll get a warning — a repeat offense suspends your account.";
const FOOD_ONLINE_ONLY_TEXT = 'Only online payment is accepted for food orders.';
const SERVICE_ONLINE_ONLY_TEXT = 'Only online payment is accepted for service bookings.';
const RENT_ONLINE_ONLY_TEXT = 'Only online payment is accepted for rentals — the owner hands the item over once the rent is paid.';
const DELIVERY_ONLINE_ONLY_TEXT = 'Delivery orders are paid online in advance — a delivery partner picks your order up from the shop.';

function ChoiceCard({ icon: Icon, label, sub, selected, disabled, onPress }: { icon: LucideIcon; label: string; sub?: string; selected?: boolean; disabled?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      className={cn(
        'flex-1 items-center gap-2 rounded-xl border px-3 py-5',
        selected ? 'border-brand bg-brand-soft' : 'border-border',
        disabled && 'opacity-55',
      )}
    >
      <Icon size={22} color={selected ? colors.brand : colors['ink-muted']} />
      <Text className={cn('text-center font-body-semibold text-sm', selected ? 'text-brand' : 'text-ink-muted')}>{label}</Text>
      {sub ? <MutedText className="text-center text-[10px]">{sub}</MutedText> : null}
    </Pressable>
  );
}

export function CheckoutSheet({ visible, summary, onClose, onDone }: { visible: boolean; summary: CartSummary; onClose: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const { isFoodOrder, hasFoodItems, isServiceOrder, isBookingOrder, hasBookingItems, hasRentItems } = summary;
  // Booking-only carts skip takeaway / delivery and go straight to payment.
  const [step, setStep] = useState<Step>(isBookingOrder ? 'payment' : isServiceOrder ? 'details' : 'channel');
  const [channel, setChannel] = useState<OrderChannel | null>(isBookingOrder ? 'BOOKING' : isServiceOrder ? 'SERVICE' : null);
  const [pickupMinutes, setPickupMinutes] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [paidOnline, setPaidOnline] = useState(false);

  const needsPickupMinutes = channel === 'TAKEAWAY' || channel === 'DINE_IN' || channel === 'SERVICE';
  const canContinueDetails = needsPickupMinutes ? Number(pickupMinutes) > 0 : address.trim().length > 3;
  const isDelivery = channel === 'DELIVERY';

  const checkout = useMutation({
    mutationFn: (method: PaymentMethod) =>
      api.orders.checkout({
        channel: channel!,
        pickupEtaMinutes: needsPickupMinutes ? Number(pickupMinutes) : undefined,
        address: channel === 'DELIVERY' ? address.trim() : undefined,
        note: hasFoodItems && note.trim() ? note.trim() : undefined,
        paymentMethod: method,
      }),
    onSuccess: (_res, method) => {
      setPaidOnline(method === 'ONLINE');
      setStep('done');
      void qc.invalidateQueries({ queryKey: CART_KEY });
      void qc.invalidateQueries({ queryKey: ['orders', 'mine'] });
    },
  });

  function goPayment() {
    setStep('payment');
    const codBlocked = isFoodOrder || isServiceOrder || hasRentItems || isDelivery;
    setNotice(codBlocked ? null : isBookingOrder ? BOOKING_COD_WARNING_TEXT : COD_WARNING_TEXT);
  }

  function next() {
    if (step === 'channel') setStep('details');
    else if (step === 'details' && hasFoodItems) setStep('note');
    else goPayment();
  }

  function back() {
    setNotice(null);
    if (step === 'payment') setStep(hasFoodItems ? 'note' : 'details');
    else if (step === 'note') setStep('details');
    else setStep('channel');
  }

  function payCash() {
    const blocked = isDelivery
      ? DELIVERY_ONLINE_ONLY_TEXT
      : isFoodOrder
        ? FOOD_ONLINE_ONLY_TEXT
        : isServiceOrder
          ? SERVICE_ONLINE_ONLY_TEXT
          : hasRentItems
            ? RENT_ONLINE_ONLY_TEXT
            : null;
    if (blocked) setNotice(blocked);
    else checkout.mutate('COD');
  }

  const title =
    step === 'channel'
      ? 'How will you get your order?'
      : step === 'details'
        ? channel === 'TAKEAWAY'
          ? 'When will you pick it up?'
          : channel === 'DELIVERY'
            ? 'Delivery address'
            : 'When will you arrive?'
        : step === 'note'
          ? 'Any instructions for the kitchen?'
          : step === 'payment'
            ? 'Choose payment method'
            : isBookingOrder
              ? 'Booking placed'
              : 'Order placed';

  const backHidden = step === 'channel' || (step === 'details' && isServiceOrder) || (step === 'payment' && isBookingOrder);
  const busy = checkout.isPending;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      icon={step === 'done' ? CheckCircle2 : ShoppingBag}
      title={title}
      subtitle={step === 'done' ? undefined : `Total ₹${summary.grandTotal.toFixed(2)}`}
      dismissable={step !== 'done' && !busy}
      footer={
        step === 'done' ? (
          <Button title="Done" className="flex-1" onPress={onDone} />
        ) : step === 'payment' ? (
          !backHidden ? <Button title="Back" variant="outline" className="flex-1" onPress={back} disabled={busy} /> : undefined
        ) : (
          <>
            {!backHidden ? <Button title="Back" variant="outline" className="flex-1" onPress={back} /> : null}
            <Button
              title={step === 'note' && !note.trim() ? 'Skip' : 'Continue'}
              className="flex-[2]"
              disabled={step === 'channel' ? !channel : step === 'details' ? !canContinueDetails : false}
              onPress={next}
            />
          </>
        )
      }
    >
      {notice ? (
        <View className="flex-row items-start gap-1.5 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2.5">
          <AlertTriangle size={14} color="#C77D2E" style={{ marginTop: 1 }} />
          <Text className="flex-1 text-xs leading-snug text-accent">{notice}</Text>
        </View>
      ) : null}

      {step === 'channel' ? (
        <>
          {hasBookingItems ? (
            <InfoNote icon={Info}>Your bookings already have their details — this choice is only for your other items.</InfoNote>
          ) : null}
          <View className="flex-row gap-3">
            <ChoiceCard icon={Store} label="Takeaway" selected={channel === 'TAKEAWAY'} onPress={() => setChannel('TAKEAWAY')} />
            <ChoiceCard icon={Truck} label="Delivery" selected={channel === 'DELIVERY'} onPress={() => setChannel('DELIVERY')} />
            {isFoodOrder ? <ChoiceCard icon={Utensils} label="Dine-in" selected={channel === 'DINE_IN'} onPress={() => setChannel('DINE_IN')} /> : null}
          </View>
        </>
      ) : null}

      {step === 'details' && needsPickupMinutes ? (
        <Field
          label="Minutes until you arrive"
          required
          hint={
            channel === 'DINE_IN'
              ? 'Please arrive within this time so your table is ready.'
              : channel === 'SERVICE'
                ? 'Please arrive within this time so the provider is ready for you.'
                : 'Please arrive within this time — the shop will hold your order for you.'
          }
        >
          <TextBox value={pickupMinutes} onChangeText={(v) => setPickupMinutes(onlyDigits(v, 4))} placeholder="e.g. 30" keyboardType="number-pad" autoFocus />
        </Field>
      ) : null}

      {step === 'details' && channel === 'DELIVERY' ? (
        <Field label="Delivery address" required>
          <TextBox multiline value={address} onChangeText={(v) => setAddress(v.slice(0, 500))} placeholder="House no., street, area, city, pincode" />
        </Field>
      ) : null}

      {step === 'note' ? (
        <Field label="Note for the shop (optional)" hint={`The shop sees this with your order. ${note.length}/${NOTE_MAX}`}>
          <View className="flex-row items-center gap-1.5 pb-1.5">
            <NotebookPen size={13} color="#94A3B8" />
            <MutedText className="text-xs">Less spicy, no onion, pack the gravy separately…</MutedText>
          </View>
          <TextBox multiline value={note} onChangeText={(v) => setNote(v.slice(0, NOTE_MAX))} placeholder="Your instructions" />
        </Field>
      ) : null}

      {step === 'payment' ? (
        <>
          {hasRentItems ? <InfoNote icon={Info}>Rentals are paid online up front — the owner releases the item once the rent is paid.</InfoNote> : null}
          {isDelivery ? (
            <InfoNote icon={MapPin}>Delivery orders are paid online in advance — a delivery partner near the shop picks it up and brings it to you.</InfoNote>
          ) : null}
          <View className="flex-row gap-3">
            <ChoiceCard icon={Wallet} label="Pay Online" disabled={busy} onPress={() => checkout.mutate('ONLINE')} />
            <ChoiceCard
              icon={Banknote}
              label={hasRentItems || isServiceOrder ? 'Cash at counter' : isBookingOrder ? 'Pay later (cash)' : 'Cash on Delivery'}
              sub={hasRentItems ? 'Not available for rentals' : isDelivery ? 'Not available for delivery' : undefined}
              disabled={busy || hasRentItems || isDelivery}
              onPress={payCash}
            />
          </View>
          {busy ? <MutedText className="text-center text-xs">Placing your order…</MutedText> : null}
        </>
      ) : null}

      {step === 'done' ? (
        <View className="items-center gap-3 py-4">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-brand-soft">
            <CheckCircle2 size={28} color="#10B981" />
          </View>
          <Text className="text-center font-body-semibold text-sm">
            {paidOnline
              ? isDelivery
                ? "Payment successful — we're finding a delivery partner near the shop. You'll be notified once it's picked up."
                : `Payment successful — your ${isBookingOrder ? 'booking' : 'order'} is confirmed!`
              : isBookingOrder
                ? 'Booking placed — pay the seller in cash.'
                : 'Order placed — pay cash when you receive it.'}
          </Text>
        </View>
      ) : null}

      <FormError message={checkout.error ? (checkout.error instanceof ApiError ? checkout.error.message : 'Could not place your order — please try again.') : null} />
    </Sheet>
  );
}
