// Gray of the icon of a folder that has no items yet (Figma node 6549:22928).
export const EMPTY_ICON_COLOR = '#aeaeae'

// True while the folder `key` of the identity (an array on the identity) has no items.
export const isFolderEmpty = (identity, key) => !Array.isArray(identity[key]) || identity[key].length === 0
