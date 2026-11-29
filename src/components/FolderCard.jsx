import { Link } from 'react-router-dom'
import { EMPTY_ICON_COLOR } from '../data/folderIcons.js'

// `Icon` is the Phosphor icon (Fill) of the folder. A folder with items shows it in its color
// on a tinted square; an empty folder (Figma node 6549:22928) shows it gray in a square with a
// dashed border and no background.
export default function FolderCard({ Icon, color, tint, empty = false, title, description, to }) {
  return (
    <Link to={to} className="folder-card">
      <div
        className={`folder-card__icon${empty ? ' folder-card__icon--empty' : ''}`}
        style={empty ? undefined : { background: tint }}
      >
        <Icon size={24} color={empty ? EMPTY_ICON_COLOR : color} weight="fill" />
      </div>
      <div className="folder-card__texts">
        <p className="folder-card__title">{title}</p>
        <p className="folder-card__description">{description}</p>
      </div>
    </Link>
  )
}
