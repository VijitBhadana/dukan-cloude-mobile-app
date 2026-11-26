// Picks a photo from the camera or gallery and shrinks it to a JPEG data URL — the
// app's version of the website's fileToResizedDataUrl (frontend/lib/image-utils.ts).

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'gallery';

export class PhotoPermissionError extends Error {}

/**
 * Returns a `data:image/jpeg;base64,...` string, or null if the person backed out.
 * `maxWidth` 1400 keeps the numbers on an ID card readable; 600 is plenty for a profile photo.
 */
export async function pickPhoto(source: PhotoSource, { maxWidth = 1400, quality = 0.82, square = false } = {}) {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new PhotoPermissionError(
      source === 'camera'
        ? 'Allow camera access in your phone settings to take a photo.'
        : 'Allow photo access in your phone settings to choose a photo.',
    );
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    allowsEditing: square,
    ...(square ? { aspect: [1, 1] as [number, number] } : {}),
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > maxWidth) context.resize({ width: maxWidth });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
  if (!saved.base64) throw new Error('Could not read this photo — try another one.');
  return `data:image/jpeg;base64,${saved.base64}`;
}
