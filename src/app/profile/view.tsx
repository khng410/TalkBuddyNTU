import { Settings, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { Empty } from '@/components/empty';
import { ErrorBanner } from '@/components/error-banner';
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

const SLOTS = [['hat', 'Hat'], ['avatar', 'Avatar'], ['frame', 'Frame'], ['badge', 'Badge']] as const;

/** The profile page itself, given everything it shows and what its buttons do. */
export function ProfileView({ fullName, email, tutor, rarity, look, photo, worn, shown, page, pages, hasItems, have, kind, error, wear, takeOff, buy, upload, photoOn, photoOff, deletePhoto }: {
  fullName: string; email: string; tutor?: boolean; rarity?: Rarity; look?: Look; photo: Photo; worn: Record<string, Item | undefined>; shown: Item[]; page: number; pages: number; hasItems: boolean;
  have: Record<string, { equipped: boolean }>; kind: string; error?: string; wear: Act; takeOff: Act; buy: Act;
  upload: (form: FormData) => void | Promise<void>; photoOn: Go; photoOff: Go; deletePhoto: Go;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>Your profile</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href="/progress"><TrendingUp aria-hidden="true" /> My progress</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href="/settings"><Settings aria-hidden="true" /> Settings</Link>
          </Button>
        </div>
      </div>
      <ErrorBanner error={error} />
      <p className="text-muted-foreground mt-0 mb-2 text-sm">This is how others see you{email ? ` (signed in as ${email})` : ''}</p>
      <ProfileCard name={fullName} look={look} tutor={tutor} rarity={rarity} />

      <section className="my-6">
        <h2>Wearing now</h2>
        {!look?.photo && SLOTS.every(([type]) => !worn[type]) ? (
          <p className="text-muted-foreground m-0">Nothing yet. <Link href="/shop" className="inline-block py-3">Visit the shop</Link></p>
        ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SLOTS.map(([type, label]) => {
            const item = worn[type];
            const photoWorn = type === 'avatar' && !!look?.photo;
            return (
              <div key={type} className="bg-card text-card-foreground flex flex-col items-center gap-2 rounded-2xl border px-3 py-3 text-center shadow-md">
                <p className="text-muted-foreground m-0 text-xs font-bold tracking-wider uppercase">{label}</p>
                <div className="bg-secondary grid size-16 place-items-center overflow-hidden rounded-full">
                  {photoWorn && photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- our own 160 px picture
                    <img src={`data:image/webp;base64,${photo.image}`} alt="Your photo" className="size-full object-cover" />
                  ) : item ? (
                    type === 'frame' ? <span className="size-10 rounded-lg border-4" style={frameStyle(item.look, 4)} /> : <ShopArt look={item.look} className="size-10" />
                  ) : (
                    <span className="text-muted-foreground text-xs">none</span>
                  )}
                </div>
                <p className="m-0 min-h-5 text-sm font-semibold">{photoWorn ? 'Your photo' : (item?.name ?? '')}</p>
                {photoWorn ? (
                  <form action={photoOff} className="m-0"><SubmitButton look="quiet">Take off</SubmitButton></form>
                ) : item ? (
                  <form action={takeOff.bind(null, item.id)} className="m-0"><SubmitButton look="quiet">Take off</SubmitButton></form>
                ) : null}
              </div>
            );
          })}
        </div>
        )}
      </section>

      <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
        <h2 className="mt-0">Your own photo</h2>
        <p className="text-muted-foreground mt-0">Use a photo as your avatar instead of one from the shop. Others in TalkBuddyNTU will see it next to your name. Wearing a shop avatar puts it away.</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="bg-secondary size-20 shrink-0 overflow-hidden rounded-full">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- our own 160 px picture
              <img src={`data:image/webp;base64,${photo.image}`} alt="Your photo" className="size-full object-cover" />
            ) : null}
          </div>
          <form action={upload} className="m-0 flex flex-wrap items-center gap-2">
            <PhotoInput />
            <SubmitButton look="cta">{photo ? 'Change photo' : 'Upload photo'}</SubmitButton>
          </form>
        </div>
        {photo && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photo.in_use ? (
              <form action={photoOff} className="m-0"><SubmitButton look="quiet">Stop using it</SubmitButton></form>
            ) : (
              <form action={photoOn} className="m-0"><SubmitButton>Use it as my avatar</SubmitButton></form>
            )}
            <form action={deletePhoto} className="m-0"><SubmitButton look="danger" confirm="Delete your photo? This cannot be undone.">Delete photo</SubmitButton></form>
          </div>
        )}
        <p className="text-muted-foreground mt-3 mb-0 text-xs">JPG, PNG or WebP. It is cut to a small square. Keep it suitable for a class: reports about photos are handled like any other report.</p>
      </section>

      <section className="my-6">
        <h2>Your items</h2>
        <KindTabs base="/profile" current={kind} />
        {shown.length === 0 ? (
          <Empty title={hasItems ? 'Nothing of this kind yet.' : 'You have no items yet.'}>
            <Link href="/shop" className="inline-block py-3">Visit the shop</Link>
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
