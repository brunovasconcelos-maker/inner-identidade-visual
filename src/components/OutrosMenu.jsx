import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, CirclesFour, Plus, Smiley, UserSound } from '@phosphor-icons/react'
import { EMPTY_ICON_COLOR, isFolderEmpty } from '../data/folderIcons.js'

export const OUTROS_ITEMS = [
  { slug: 'biblioteca-de-icones', label: 'Biblioteca de ícones' },
  { slug: 'fotografia', label: 'Fotografia' },
  { slug: 'tom-de-voz', label: 'Tom de voz' },
  { slug: 'personalidade', label: 'Personalidade' },
]

// Icon, color and identity folder of each item. An item whose folder has no items shows its icon
// in the gray of the empty folder cards.
const ITEM_ICONS = {
  'biblioteca-de-icones': { Icon: CirclesFour, color: '#db5757', key: 'bibliotecaDeIcones' },
  fotografia: { Icon: Camera, color: '#57dbd0', key: 'fotografia' },
  'tom-de-voz': { Icon: UserSound, color: '#a457db', key: 'tomDeVoz' },
  personalidade: { Icon: Smiley, color: '#db9957', key: 'personalidade' },
}

function ItemIcon({ identity, slug }) {
  const { Icon, color, key } = ITEM_ICONS[slug]
  return <Icon size={24} color={isFolderEmpty(identity, key) ? EMPTY_ICON_COLOR : color} weight="fill" />
}

export default function OutrosMenu({ identity }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function onMouseDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="outros" ref={rootRef}>
      <button
        type="button"
        className={`outros__card${open ? ' outros__card--selected' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="outros__icon">
          <Plus size={20} color="#5d5d5d" weight="regular" />
        </span>
        <span className="outros__label">Outros</span>
      </button>
      {open ? (
        <div className="outros__menu" role="menu">
          {OUTROS_ITEMS.map((item) => (
            <Link
              key={item.slug}
              role="menuitem"
              className="outros__item"
              to={`/id/${identity.id}/${item.slug}`}
            >
              <ItemIcon identity={identity} slug={item.slug} />
              <span className="outros__item-label">{item.label}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )
}
