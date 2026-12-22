/** "1 point", "2 points": for words whose plural only adds an s. */
export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
