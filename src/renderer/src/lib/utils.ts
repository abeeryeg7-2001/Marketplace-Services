import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * shadcn-style class merge, so components installed from 21st.dev (`npx shadcn add https://21st.dev/r/...`) work as written.
 * Taught our own scale: `text-md`/`text-display`/`text-hero` are sizes, not colours.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['xs', 'sm', 'base', 'md', 'lg', 'xl', 'display', 'hero'] }],
      shadow: [{ shadow: ['card', 'pop', 'glow'] }]
    }
  }
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
