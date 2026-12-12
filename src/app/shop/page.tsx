import { requireUser } from '@/lib/auth';
import { shopClosed } from '@/lib/flags';
import { balance, buy, equip, listItems, owned, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';

async function purchase(itemId: string) {
  'use server';
  await act('/shop', async () => buy((await requireUser()).id, itemId));
}
async function wear(itemId: string) {
  'use server';
  await act('/shop', async () => equip((await requireUser()).id, itemId));
}

export default async function Shop({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { error } = await searchParams;
  const [items, mine] = await Promise.all([listItems(), owned(user.id)]);
  const shops: Role[] = user.tutorStatus === 'approved' ? ['student', 'tutor'] : ['student'];

  return (
    <>
      <h1>Shop</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {await Promise.all(
        shops.map(async (role) => {
          const forSale = items.filter((i) => i.shop === role && (i.active || mine.some((o) => o.item_id === i.id)));
          return (
            <section key={role}>
              <h2>{role === 'student' ? 'Student shop' : 'Tutor shop'}: {await balance(user.id, role)} points</h2>
              {(await shopClosed(user.id, role)) && <p className="error">This shop is closed to you for now.</p>}
              {forSale.length === 0 && <p>Nothing here yet.</p>}
              <ul>
                {forSale.map((item) => {
                  const have = mine.find((o) => o.item_id === item.id);
                  return (
                    <li key={item.id} className="row">
                      {item.type === 'frame' ? <span style={{ border: `2px solid ${item.look}`, borderRadius: 6, padding: '0 0.3rem' }}>{item.name}</span> : <span>{item.look} {item.name}</span>}
                      {!have && <form action={purchase.bind(null, item.id)}><button>Buy for {item.price}</button></form>}
                      {have && item.type === 'priority_booking' && <span>Yours</span>}
                      {have && item.type !== 'priority_booking' &&
                        (have.equipped ? <span>Wearing</span> : <form action={wear.bind(null, item.id)}><button>Wear</button></form>)}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        }),
      )}
    </>
  );
}
