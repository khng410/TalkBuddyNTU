/** One page of a list; the page asked for in the address is pulled into range, so a stale link still shows something. */
export function paged<T>(list: T[], asked: string | undefined, size: number) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(asked)) || 1));
  return { rows: list.slice((page - 1) * size, page * size), page, pages };
}
