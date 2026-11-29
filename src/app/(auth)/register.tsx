import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router, useLocalSearchParams } from 'expo-router';
import {
  Bike,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Fingerprint,
  Hash,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useController, useForm, type Control } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { FormInput } from '@/components/form-input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipSelect, ChoiceCards } from '@/components/ui/choice-cards';
import { ErrorNote } from '@/components/ui/error-note';
import { Input } from '@/components/ui/input';
import { PhotoField } from '@/components/ui/photo-field';
import { Screen } from '@/components/ui/screen';
import { Heading, MutedText, Text } from '@/components/ui/text';
import { api } from '@/lib/api/endpoints';
import { emptyRegisterForm, registerSchema, type RegisterForm, type SignUpRole } from '@/lib/auth/register-schema';
import { VEHICLE_TYPES, digitsOnly, formatAadhaar, upperAlnum } from '@/lib/kyc';
import { useTheme } from '@/lib/theme/theme-provider';

const ROLES = [
  { value: 'BUYER', label: 'Buyer', text: 'Browse, book and buy near you', icon: ShoppingBag },
  { value: 'SELLER', label: 'Seller', text: 'List your shop, products and services', icon: Briefcase },
  { value: 'DELIVERY', label: 'Delivery partner', text: 'Deliver orders and earn', icon: Bike },
] as const;

const ROLE_LABEL: Record<SignUpRole, string> = { BUYER: 'Buyer', SELLER: 'Seller', DELIVERY: 'Delivery Partner' };

// Short versions of the website's "Why we ask for these details" panel.
const WHY: Record<'SELLER' | 'DELIVERY', string[]> = {
  SELLER: [
    'Aadhaar proves you are a real person. Your full number is never stored — only a locked code and the last 4 digits.',
    'GST is optional — adding it keeps the marketplace tax-compliant and builds buyer trust.',
    'Your details are used only for security — never sold, never shown to buyers.',
  ],
  DELIVERY: [
    'Aadhaar and driving licence confirm who you are and that you can drive.',
    'Vehicle details help shops and buyers recognise you at pickup and drop-off.',
    'Your document photos are seen only by our admin team.',
  ],
};

function SectionTitle({ step, title }: { step: number; title: string }) {
  return (
    <View className="mb-3 mt-8 flex-row items-center gap-2.5">
      <View className="h-6 w-6 items-center justify-center rounded-full bg-brand">
        <Text className="font-body-bold text-xs text-brand-ink">{step}</Text>
      </View>
      <Text className="font-display-semibold text-[17px]">{title}</Text>
    </View>
  );
}

function WhyWeAsk({ role }: { role: 'SELLER' | 'DELIVERY' }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card className="mt-3 px-4 py-3">
      <Pressable onPress={() => setOpen((o) => !o)} className="flex-row items-center gap-2" accessibilityRole="button">
        <ShieldCheck size={17} color={colors.brand} />
        <Text className="flex-1 font-body-semibold text-[13px]">Why we ask for these details</Text>
        {open ? <ChevronUp size={17} color={colors['ink-muted']} /> : <ChevronDown size={17} color={colors['ink-muted']} />}
      </Pressable>
      {open ? (
        <View className="mt-3 gap-2">
          {WHY[role].map((line) => (
            <View key={line} className="flex-row gap-2">
              <Text className="text-brand">•</Text>
              <Text className="flex-1 text-xs leading-snug text-ink-muted">{line}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// Accounts — buyer, seller or delivery — are only created with this form (details + email OTP).
// "Continue with Google" lives on the login screen and only opens an account that already exists.
export default function Register() {
  // "/register?role=SELLER" opens the form with that role picked (e.g. from a "Start selling" link).
  const params = useLocalSearchParams<{ role?: string }>();
  const initialRole: SignUpRole = params.role === 'SELLER' || params.role === 'DELIVERY' ? params.role : 'BUYER';
  const [error, setError] = useState('');
  const schema = useMemo(() => registerSchema(), []);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(schema), defaultValues: { ...emptyRegisterForm, role: initialRole } });
  const role = watch('role');
  const vehicleType = watch('vehicleType');

  const aadhaarImage = useController({ control, name: 'aadhaarImage' });
  const licenseImage = useController({ control, name: 'licenseImage' });
  const vehicle = useController({ control, name: 'vehicleType' });

  function pickRole(next: SignUpRole) {
    setValue('role', next);
    setError('');
  }

  const onSubmit = handleSubmit(
    async (v) => {
      setError('');
      const isSeller = v.role === 'SELLER';
      const isDelivery = v.role === 'DELIVERY';
      try {
        const res = await api.auth.register({
          name: v.name.trim(),
          email: v.email.trim(),
          password: v.password,
          phone: v.phone || undefined,
          role: v.role,
          ...(isSeller ? { aadhaar: v.aadhaar, gstin: v.gstin || undefined } : {}),
          ...(isDelivery
            ? {
                aadhaar: v.aadhaar,
                aadhaarImage: v.aadhaarImage,
                licenseNumber: v.licenseNumber,
                licenseImage: v.licenseImage,
                vehicleType: v.vehicleType,
                vehicleNumber: v.vehicleType !== 'BICYCLE' ? v.vehicleNumber : undefined,
                address: v.address.trim(),
              }
            : {}),
        });
        router.push({ pathname: '/(auth)/verify-otp', params: { email: res.email ?? v.email.trim() } });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not create your account. Please try again.');
      }
    },
    () => setError('Please fix the highlighted fields above.'),
  );

  const gstField = (
    <FormInput
      control={control}
      name="gstin"
      label="GST number"
      hint="Optional"
      icon={Receipt}
      placeholder="22ABCDE1234F1Z5"
      autoCapitalize="characters"
      autoCorrect={false}
      maxLength={15}
      clean={(t) => upperAlnum(t, 15)}
    />
  );

  let step = 1;
  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <Heading className="text-3xl">Create your account</Heading>
        <MutedText className="mt-2">Buy, sell and deliver across every Cloude.</MutedText>

        <SectionTitle step={step++} title="I want to join as" />
        <ChoiceCards options={ROLES} value={role} onChange={pickRole} />
        {role === 'SELLER' || role === 'DELIVERY' ? <WhyWeAsk role={role} /> : null}

        <SectionTitle step={step++} title="Your details" />
        <View className="gap-5">
          <FormInput control={control} name="name" label="Full name" icon={User} placeholder="Jane Doe" autoComplete="name" />
          <FormInput
            control={control}
            name="email"
            label="Email"
            hint="We'll send a code here"
            icon={Mail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <FormInput
            control={control}
            name="phone"
            label={role === 'DELIVERY' ? 'Phone *' : 'Phone (optional)'}
            hint={role === 'DELIVERY' ? 'Shops & buyers will call you' : undefined}
            icon={Phone}
            prefix="+91"
            placeholder="9876543210"
            keyboardType="number-pad"
            autoComplete="tel"
            maxLength={10}
            clean={(t) => digitsOnly(t, 10)}
          />
        </View>

        {role !== 'BUYER' ? (
          <>
            <SectionTitle step={step++} title={role === 'SELLER' ? 'Seller verification' : 'Delivery partner papers'} />
            <View className="gap-5">
              <AadhaarField control={control} />
              {role === 'DELIVERY' ? (
                <>
                  <PhotoField
                    label="Aadhaar card photo"
                    value={aadhaarImage.field.value}
                    onChange={aadhaarImage.field.onChange}
                    error={aadhaarImage.fieldState.error?.message}
                  />
                  <FormInput
                    control={control}
                    name="licenseNumber"
                    label="Driving licence number *"
                    hint="As printed on your licence"
                    icon={IdCard}
                    placeholder="UP1420190012345"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={17}
                    clean={(t) => upperAlnum(t, 17)}
                  />
                  <PhotoField
                    label="Driving licence photo"
                    value={licenseImage.field.value}
                    onChange={licenseImage.field.onChange}
                    error={licenseImage.fieldState.error?.message}
                  />
                  <ChipSelect
                    label="Your vehicle *"
                    options={VEHICLE_TYPES}
                    value={vehicle.field.value as (typeof VEHICLE_TYPES)[number]['value'] | ''}
                    onChange={vehicle.field.onChange}
                    error={vehicle.fieldState.error?.message}
                  />
                  {vehicleType && vehicleType !== 'BICYCLE' ? (
                    <FormInput
                      control={control}
                      name="vehicleNumber"
                      label="Vehicle number *"
                      hint="From the number plate"
                      icon={Hash}
                      placeholder="UP15AB1234"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={11}
                      clean={(t) => upperAlnum(t, 11)}
                    />
                  ) : null}
                  <FormInput
                    control={control}
                    name="address"
                    label="Full address *"
                    hint="Where you live"
                    icon={MapPin}
                    placeholder="House no., street, area, city, pincode"
                    multiline
                    maxLength={300}
                  />
                </>
              ) : (
                // Sellers: only an optional GST number (no PAN) — same as the website.
                gstField
              )}
            </View>
          </>
        ) : null}

        <SectionTitle step={step++} title="Set a password" />
        <FormInput
          control={control}
          name="password"
          password
          label="Password"
          hint="At least 6 characters"
          placeholder="Create a password"
          autoComplete="new-password"
          textContentType="newPassword"
        />

        <View className="mt-7 gap-4">
          {error ? <ErrorNote message={error} /> : null}
          <Button title={`Create account as ${ROLE_LABEL[role]}`} loading={isSubmitting} onPress={() => onSubmit()} />
          <MutedText className="text-center text-xs">
            {"We'll email you a 6-digit code to confirm it's you."}
          </MutedText>
        </View>

        <View className="mt-6 flex-row flex-wrap items-center justify-center gap-1">
          <Text className="text-sm text-ink-muted">Already have an account?</Text>
          <Link href="/(auth)/login" replace asChild>
            <Pressable accessibilityRole="link" hitSlop={8}>
              <Text className="font-body-semibold text-sm text-brand">Log in</Text>
            </Pressable>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** Aadhaar shown as "1234 5678 9012" while the form keeps the 12 digits. */
function AadhaarField({ control }: { control: Control<RegisterForm> }) {
  const { field, fieldState } = useController({ control, name: 'aadhaar' });
  return (
    <Input
      label="Aadhaar number *"
      hint="12 digits"
      icon={Fingerprint}
      placeholder="1234 5678 9012"
      keyboardType="number-pad"
      maxLength={14}
      value={formatAadhaar(field.value)}
      onChangeText={(t) => field.onChange(digitsOnly(t, 12))}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}
