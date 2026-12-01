import type { ComponentProps } from 'react'
import { TextInput } from '../ui/TextInput'

/** A labelled one-line input of a settings form; `children` is an adornment at its right edge. */
export function FormField({ id, label, children, ...input }: ComponentProps<'input'> & { id: string; label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-soft">
        {label}
      </label>
      <div className="relative">
        <TextInput id={id} {...input} className="h-9 w-full rounded-md pr-9 pl-3 font-mono" />
        {children}
      </div>
    </div>
  )
}
