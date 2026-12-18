import './WelcomeBackdrop.css'

// Owned by Developer 2 (Sachin). The mountain photograph behind welcome and sign-in: a tall single
// peak on phones, the wide range on landscape screens. Decorative, so it has no alt text.

export function WelcomeBackdrop({ quiet = false }: { quiet?: boolean }) {
  return (
    <div className={'welcome-backdrop' + (quiet ? ' is-quiet' : '')} aria-hidden="true">
      <picture>
        <source
          media="(min-aspect-ratio: 1/1)"
          type="image/webp"
          srcSet="/welcome/landscape-1280.webp 1280w, /welcome/landscape-2000.webp 2000w"
          sizes="100vw"
        />
        <img
          src="/welcome/portrait-1125.webp"
          srcSet="/welcome/portrait-750.webp 750w, /welcome/portrait-1125.webp 1125w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      </picture>
    </div>
  )
}
