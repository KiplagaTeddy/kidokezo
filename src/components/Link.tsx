import type { ComponentProps } from 'react'

type Props = Omit<ComponentProps<'a'>, 'href'> & { to: string }

// A plain anchor. The browser already handles clicks, middle-click and
// "open in new tab" for anchors, and the hash change does the navigation.
export default function Link({ to, ...rest }: Props) {
  return <a href={`#${to}`} {...rest} />
}