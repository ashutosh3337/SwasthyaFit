import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './config';

/**
 * Converts a base64 Data URL to a Blob for Firebase Storage upload
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Uploads a progress photo to Firebase Cloud Storage under users/{uid}/progressPhotos/
 * Returns the permanent HTTPS download URL.
 * If upload fails or if guest/offline, gracefully returns the original data URL so no data is lost.
 */
export async function uploadProgressPhotoToStorage(
  uid: string,
  imageInput: string | File | Blob,
  angle: 'front' | 'side' | 'back' = 'front'
): Promise<string> {
  // If it's already an http(s) URL (e.g. from existing cloud storage or SVG), return as-is
  if (typeof imageInput === 'string' && (imageInput.startsWith('http://') || imageInput.startsWith('https://'))) {
    return imageInput;
  }

  if (!uid) {
    return typeof imageInput === 'string' ? imageInput : '';
  }

  try {
    let blob: Blob;
    let contentType = 'image/jpeg';

    if (imageInput instanceof File || imageInput instanceof Blob) {
      blob = imageInput;
      contentType = imageInput.type || 'image/jpeg';
    } else if (typeof imageInput === 'string' && imageInput.startsWith('data:')) {
      blob = dataUrlToBlob(imageInput);
      const mimeMatch = imageInput.match(/data:([^;]+);/);
      if (mimeMatch) contentType = mimeMatch[1];
    } else {
      return typeof imageInput === 'string' ? imageInput : '';
    }

    const filename = `${Date.now()}_${angle}_${Math.random().toString(36).substring(2, 7)}.jpg`;
    const storagePath = `users/${uid}/progressPhotos/${filename}`;
    const storageRef = ref(storage, storagePath);

    const snapshot = await uploadBytes(storageRef, blob, {
      contentType,
      customMetadata: {
        userId: uid,
        uploadedAt: new Date().toISOString(),
        viewAngle: angle,
      },
    });

    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.warn('Firebase Storage upload failed, falling back to local photo:', error);
    // Graceful fallback to raw input so the user's photo is never lost
    return typeof imageInput === 'string' ? imageInput : '';
  }
}
