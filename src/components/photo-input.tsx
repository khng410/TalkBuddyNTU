'use client';
import { useT } from '@/components/lang';

/** Scales a picture down so its longer side is at most `max` pixels, as a JPEG; or, to keep see-through parts, as a WebP or PNG. */
export async function smaller(file: File, max = 1024, seeThrough = false) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const paint = canvas.getContext('2d')!;
  if (!seeThrough) {
    paint.fillStyle = '#fff'; // JPEG has no see-through: without this it turns black
    paint.fillRect(0, 0, canvas.width, canvas.height);
  }
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, seeThrough ? 'image/webp' : 'image/jpeg', 0.9));
  if (!blob) throw new Error('could not shrink');
  return new File([blob], `photo.${blob.type.split('/')[1]}`, { type: blob.type });
}

/** The photo box. A phone photo is made small here, because the server refuses a form over 4 MB before our code runs. */
export function PhotoInput({ required = true, max = 1024, label }: { required?: boolean; max?: number; label?: string }) {
  const t = useT();
  async function shrinkChosen({ currentTarget: input }: React.ChangeEvent<HTMLInputElement>) {
    const file = input.files?.[0];
    if (!file) return input.setCustomValidity('');
    input.setCustomValidity(t('The photo is still being prepared: try again in a moment', 'Ảnh đang được chuẩn bị: hãy thử lại sau giây lát'));
    try {
      const box = new DataTransfer();
      box.items.add(await smaller(file, max));
      input.files = box.files;
      input.setCustomValidity('');
    } catch {
      // not a picture the browser can read: send it as it is, unless it is too big for the server
      input.setCustomValidity(file.size > 3 * 1024 * 1024 ? t('The photo is too big: use one under 3 MB', 'Ảnh quá lớn: hãy dùng ảnh dưới 3 MB') : '');
      input.reportValidity();
    }
  }
  return <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required={required} aria-label={label ?? t('Choose a photo', 'Chọn ảnh')} onChange={shrinkChosen} className="w-full min-w-0 text-sm" />;
}
