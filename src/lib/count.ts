/** "1 point", "2 points"; `many` is for words whose plural does more than add an s. */
export const count = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
