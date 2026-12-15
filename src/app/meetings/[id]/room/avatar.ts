// the circle behind a person's initial: the same name always gets the same colour
const colours = ['bg-[#ff7a59]', 'bg-[#ffb627]', 'bg-[#7fd1d8]', 'bg-[#c86bd1] text-white!', 'bg-[#4aaebd]', 'bg-[#ff5d8f]'];
export const colourOf = (name: string) => colours[[...name].reduce((sum, ch) => sum + ch.codePointAt(0)!, 0) % colours.length];
// Vietnamese names end with the given name, the one people are called by
export const initial = (name: string) => name.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? '?';
