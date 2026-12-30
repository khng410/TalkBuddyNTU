import { Settings, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { getT } from '@/lib/lang-server';
import { Empty } from '@/components/empty';
import { PageError } from '@/components/page-error';
import { KindTabs } from '@/components/kind-tabs';
import { Pager } from '@/components/pager';
import { PhotoInput } from '@/components/photo-input';
import { ProfileCard } from '@/components/profile-card';
import { ShopArt } from '@/components/shop-art';
import { ShopTile } from '@/components/shop-tile';
import { SubmitButton } from '@/components/submit';
import { Button } from '@/components/ui/button';
import { frameStyle } from '@/lib/look';
import type { Rarity } from '@/lib/rarity';
import type { Item, Look } from '@/lib/shop';

type Act = (itemId: string) => void | Promise<void>;
type Go = () => void | Promise<void>;
export type Photo = { image: string; in_use: boolean; updated_at: string } | null;

const SLOTS = ['hat', 'avatar', 'frame', 'badge'] as const;

/** The profile page itself, given everything it shows and what its buttons do. */
export async function ProfileView({ fullName, email, tutor, rarity, look, photo, worn, shown, page, pages, hasItems, have, kind, error, wear, takeOff, buy, upload, photoOn, photoOff, deletePhoto }: {
  fullName: string; email: string; tutor?: boolean; rarity?: Rarity; look?: Look; photo: Photo; worn: Record<string, Item | undefined>; shown: Item[]; page: number; pages: number; hasItems: boolean;
  have: Record<string, { equipped: boolean }>; kind: string; error?: string; wear: Act; takeOff: Act; buy: Act;
  upload: (form: FormData) => void | Promise<void>; photoOn: Go; photoOff: Go; deletePhoto: Go;
}) {
  const t = await getT();
  const slot = { hat: t('Hat', 'Mũ'), avatar: t('Avatar', 'Ảnh đại diện'), frame: t('Frame', 'Khung tên'), badge: t('Badge', 'Huy hiệu') };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>{t('Your profile', 'Hồ sơ của bạn')}</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href="/progress"><TrendingUp aria-hidden="true" /> {t('My progress', 'Tiến bộ của tôi')}</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href="/settings"><Settings aria-hidden="true" /> {t('Settings', 'Cài đặt')}</Link>
          </Button>
        </div>
      </div>
      <PageError error={error} />
      <p className="text-muted-foreground mt-0 mb-2 text-sm">{t('This is how others see you', 'Đây là cách người khác nhìn thấy bạn')}{email ? t(` (signed in as ${email})`, ` (đang đăng nhập bằng ${email})`) : ''}</p>
      <ProfileCard name={fullName} look={look} tutor={tutor} rarity={rarity} />

      <section className="my-6">
        <h2>{t('Wearing now', 'Đang dùng')}</h2>
        {!look?.photo && SLOTS.every((type) => !worn[type]) ? (
          <p className="text-muted-foreground m-0">{t('Nothing yet.', 'Chưa có gì.')} <Link href="/shop" className="inline-block py-3">{t('Visit the shop', 'Ghé cửa hàng')}</Link></p>
        ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SLOTS.map((type) => {
            const item = worn[type];
            const photoWorn = type === 'avatar' && !!look?.photo;
            return (
              <div key={type} className="bg-card text-card-foreground flex flex-col items-center gap-2 rounded-2xl border px-3 py-3 text-center shadow-md">
                <p className="text-muted-foreground m-0 text-xs font-bold tracking-wider uppercase">{slot[type]}</p>
                <div className="bg-secondary grid size-16 place-items-center overflow-hidden rounded-full">
                  {photoWorn && photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- our own 160 px picture
                    <img src={`data:image/webp;base64,${photo.image}`} alt={t('Your photo', 'Ảnh của bạn')} className="size-full object-cover" />
                  ) : item ? (
                    type === 'frame' ? <span className="size-10 rounded-lg border-4" style={frameStyle(item.look, 4)} /> : <ShopArt look={item.look} className="size-10" />
                  ) : (
                    <span className="text-muted-foreground text-xs">{t('none', 'trống')}</span>
                  )}
                </div>
                <p className="m-0 min-h-5 text-sm font-semibold">{photoWorn ? t('Your photo', 'Ảnh của bạn') : (item?.name ?? '')}</p>
                {photoWorn ? (
                  <form action={photoOff} className="m-0"><SubmitButton look="quiet">{t('Take off', 'Tháo ra')}</SubmitButton></form>
                ) : item ? (
                  <form action={takeOff.bind(null, item.id)} className="m-0"><SubmitButton look="quiet">{t('Take off', 'Tháo ra')}</SubmitButton></form>
                ) : null}
              </div>
            );
          })}
        </div>
        )}
      </section>

      <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
        <h2 className="mt-0">{t('Your own photo', 'Ảnh của riêng bạn')}</h2>
        <p className="text-muted-foreground mt-0">{t('Use a photo as your avatar instead of one from the shop. Others in TalkBuddyNTU will see it next to your name. Wearing a shop avatar puts it away.', 'Dùng ảnh của bạn làm ảnh đại diện thay cho ảnh trong cửa hàng. Mọi người trong TalkBuddyNTU sẽ thấy ảnh cạnh tên bạn. Nếu bạn dùng ảnh đại diện của cửa hàng, ảnh này được cất đi.')}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="bg-secondary size-20 shrink-0 overflow-hidden rounded-full">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- our own 160 px picture
              <img src={`data:image/webp;base64,${photo.image}`} alt={t('Your photo', 'Ảnh của bạn')} className="size-full object-cover" />
            ) : null}
          </div>
          <form action={upload} className="m-0 flex flex-wrap items-center gap-2">
            <PhotoInput />
            <SubmitButton look="cta">{photo ? t('Change photo', 'Đổi ảnh') : t('Upload photo', 'Tải ảnh lên')}</SubmitButton>
          </form>
        </div>
        {photo && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photo.in_use ? (
              <form action={photoOff} className="m-0"><SubmitButton look="quiet">{t('Stop using it', 'Ngừng dùng')}</SubmitButton></form>
            ) : (
              <form action={photoOn} className="m-0"><SubmitButton>{t('Use it as my avatar', 'Dùng làm ảnh đại diện')}</SubmitButton></form>
            )}
            <form action={deletePhoto} className="m-0"><SubmitButton look="danger" confirm={t('Delete your photo? This cannot be undone.', 'Xóa ảnh của bạn? Không thể hoàn tác.')}>{t('Delete photo', 'Xóa ảnh')}</SubmitButton></form>
          </div>
        )}
        <p className="text-muted-foreground mt-3 mb-0 text-xs">{t('JPG, PNG or WebP. It is cut to a small square. Keep it suitable for a class: reports about photos are handled like any other report.', 'JPG, PNG hoặc WebP. Ảnh được cắt thành hình vuông nhỏ. Hãy chọn ảnh phù hợp với lớp học: báo cáo về ảnh được xử lý như mọi báo cáo khác.')}</p>
      </section>

      <section className="my-6">
        <h2>{t('Your items', 'Vật phẩm của bạn')}</h2>
        <KindTabs base="/profile" current={kind} />
        {shown.length === 0 ? (
          <Empty title={hasItems ? t('Nothing of this kind yet.', 'Chưa có vật phẩm loại này.') : t('You have no items yet.', 'Bạn chưa có vật phẩm nào.')}>
            <Link href="/shop" className="inline-block py-3">{t('Visit the shop', 'Ghé cửa hàng')}</Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((item) => (
              <ShopTile key={item.id} item={item} have={have[item.id]} points={0} buy={buy} wear={wear} takeOff={takeOff} />
            ))}
          </div>
        )}
        <Pager base={`/profile?kind=${kind}`} page={page} pages={pages} scroll={false} />
      </section>
    </>
  );
}
