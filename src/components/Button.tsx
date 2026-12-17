import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { buttonClass, type ButtonLook } from './helpers'
import { Icon } from './Icon'

// Shared UI. Owned by Developer 2 (Sachin).
// <Button variant="primary|secondary|ghost" icon="share" block>Share</Button>
// <LinkButton to="/passport" variant="secondary">Open passport</LinkButton>
// Primary is the one main action on a screen. 48 px tall (52 with size="lg"), never smaller than 44.

export type ButtonProps = ButtonLook & ButtonHTMLAttributes<HTMLButtonElement> & { children?: ReactNode }

export function Button({ variant, size, icon, block, className, type = 'button', children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, block }, className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

export type LinkButtonProps = ButtonLook & LinkProps

export function LinkButton({ variant, size, icon, block, className, children, ...rest }: LinkButtonProps) {
  return (
    <Link className={buttonClass({ variant, size, block }, typeof className === 'string' ? className : undefined)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </Link>
  )
}
