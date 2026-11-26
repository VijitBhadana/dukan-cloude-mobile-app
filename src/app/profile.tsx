import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, Stack } from 'expo-router';
import { Building2, Camera, Mail, MapPin, Phone, User } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { FormInput } from '@/components/form-input';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ErrorNote } from '@/components/ui/error-note';
import { Input } from '@/components/ui/input';
import { askPhotoSource } from '@/components/ui/photo-field';
import { Screen } from '@/components/ui/screen';
import { MutedText, Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { profileSchema, type ProfileForm } from '@/lib/auth/schemas';
import { useAuth } from '@/lib/auth/store';
import { pickPhoto, PhotoPermissionError } from '@/lib/image';
import { digitsOnly } from '@/lib/kyc';
import { useTheme } from '@/lib/theme/theme-provider';

/** Edit profile: photo, name, city, pincode. Email and phone are shown but not editable. */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const updateUser = useAuth((s) => s.updateUser);
  const queryClient = useQueryClient();
  // A photo uploaded on this screen shows right away, before /users/me is fetched again.
  const [uploadedAvatar, setUploadedAvatar] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const { data: me, isLoading } = useQuery({ queryKey: ['users', 'me'], queryFn: api.users.me, enabled: !!user });
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<ProfileForm>({ resolver: zodResolver(profileSchema), defaultValues: { name: '', city: '', pincode: '' } });

  useEffect(() => {
    if (!me) return;
    reset({ name: me.name ?? '', city: me.city ?? '', pincode: me.pincode ?? '' });
  }, [me, reset]);
  const avatarUrl = uploadedAvatar ?? me?.avatarUrl ?? null;

  if (!user) return <Redirect href="/(auth)/login" />;

  async function changePhoto() {
    const source = await askPhotoSource('Profile photo');
    if (!source) return;
    setError('');
    setUploading(true);
    try {
      const dataUrl = await pickPhoto(source, { maxWidth: 600, quality: 0.8, square: true });
      if (!dataUrl) return;
      const { url } = await api.uploads.image('avatars', dataUrl);
      await api.users.updateMe({ avatarUrl: url });
      setUploadedAvatar(url);
      void queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
    } catch (err) {
      if (err instanceof PhotoPermissionError) setError(err.message);
      else if (err instanceof ApiError && err.status === 404) setError('Photo upload will work after the server update.');
      else setError(err instanceof Error ? err.message : 'Could not change the photo.');
    } finally {
      setUploading(false);
    }
  }

  const onSave = handleSubmit(async (v) => {
    setError('');
    setSaved(false);
    try {
      const updated = await api.users.updateMe({
        name: v.name.trim(),
        city: v.city.trim(),
        // The backend only accepts 6 digits; left out, the saved pincode stays as it is.
        pincode: v.pincode || undefined,
      });
      await updateUser({ name: updated.name });
      reset({ name: updated.name, city: updated.city ?? '', pincode: updated.pincode ?? '' });
      queryClient.setQueryData(['users', 'me'], (old: object | undefined) => ({ ...old, ...updated }));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    }
  });

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Edit profile',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: 'Manrope_700Bold' },
        }}
      />
      <Screen edges={['bottom']}>
        {isLoading ? (
          <View className="items-center py-16">
            <ActivityIndicator color={colors.brand} />
          </View>
        ) : (
          <>
            <View className="items-center">
              <Pressable onPress={changePhoto} disabled={uploading} accessibilityRole="button" accessibilityLabel="Change profile photo">
                <Avatar name={user.name} url={avatarUrl} size={96} />
                <View className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-bg bg-brand">
                  {uploading ? <ActivityIndicator size="small" color={colors['brand-ink']} /> : <Camera size={16} color={colors['brand-ink']} />}
                </View>
              </Pressable>
              <MutedText className="mt-2 text-xs">Tap the photo to change it</MutedText>
            </View>

            <View className="mt-8 gap-5">
              <FormInput control={control} name="name" label="Full name" icon={User} autoComplete="name" />
              <FormInput control={control} name="city" label="City" hint="Optional" icon={Building2} placeholder="e.g. Meerut" />
              <FormInput
                control={control}
                name="pincode"
                label="Pincode"
                hint="Optional"
                icon={MapPin}
                placeholder="250001"
                keyboardType="number-pad"
                maxLength={6}
                clean={(t) => digitsOnly(t, 6)}
              />
              <Input label="Email" icon={Mail} value={me?.email ?? user.email} editable={false} className="opacity-70" />
              {me?.phone ? <Input label="Phone" icon={Phone} prefix="+91" value={me.phone} editable={false} className="opacity-70" /> : null}
            </View>

            <View className="mt-7 gap-4">
              {error ? <ErrorNote message={error} /> : null}
              {saved && !isDirty ? <Text className="text-center text-[13px] text-brand">Profile saved.</Text> : null}
              <Button title="Save changes" loading={isSubmitting} disabled={!isDirty} onPress={() => onSave()} />
              <Button title="Back" variant="ghost" onPress={() => router.back()} />
            </View>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
