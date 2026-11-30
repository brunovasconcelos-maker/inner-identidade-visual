import EmptyStateArt from './EmptyStateArt.jsx'
import { FOLDER_EMPTY_STATES } from '../data/folderEmptyStates.js'

// Empty state of a folder without items (Figma node 6554:23092): illustration with the folder
// icon, title, text and the buttons. `disabled` is the set of action ids that are not allowed.
export default function FolderEmptyState({ slug, disabled = [], onAction }) {
  const { Icon, title, text, primary, secondary } = FOLDER_EMPTY_STATES[slug]
  return (
    <div className="empty-state empty-state--folder-grid">
      <EmptyStateArt icon={<Icon size={47} color="#5d5d5d" weight="fill" />} />
      <div className="empty-state__content">
        <div className="empty-state__texts">
          <p className="empty-state__title">{title}</p>
          <p className="empty-state__subtitle">{text}</p>
        </div>
        <div className="empty-state__buttons">
          <button
            type="button"
            className="btn btn--primary btn--wide"
            disabled={disabled.includes(primary.action)}
            onClick={() => onAction(primary.action)}
          >
            <span className="btn__label">{primary.label}</span>
          </button>
          {secondary ? (
            <button
              type="button"
              className="btn btn--outline btn--outline-strong"
              disabled={disabled.includes(secondary.action)}
              onClick={() => onAction(secondary.action)}
            >
              <span className="btn__label">{secondary.label}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
