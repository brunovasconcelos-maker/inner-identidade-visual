import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowsClockwise, CaretRight, CheckSquare, Square, X } from '@phosphor-icons/react'
import AdvancedPanel from './AdvancedPanel.jsx'
import ConfirmDiscard from './ConfirmDiscard.jsx'
import MonoPanel from './MonoPanel.jsx'
import MonoSummary from './MonoSummary.jsx'
import TypePanel from './TypePanel.jsx'
import { newId } from '../../data/identities.jsx'
import { findLogoType, usedLogoTypes } from '../../data/logoTypes.js'
import { ASSET_KINDS } from '../../data/assetKinds.js'
import { defaultUsageRights } from '../../data/usageRights.js'
import { useObjectUrl } from '../../hooks/useObjectUrl.js'
import AssetPreview from './AssetPreview.jsx'
import { openFilePicker, readImageSize, validateImageFile } from '../../utils/files.js'

// File name without its extension.
function stripExtension(fileName) {
  const dot = fileName.lastIndexOf('.')
  return dot > 0 ? fileName.slice(0, dot) : fileName
}

// The type always comes from the chooser (`upload.type`).
function initialDraft(identity, format, kind, file, typeId) {
  const type = kind.hasType ? findLogoType(typeId) : null
  return {
    type: type ? type.id : null,
    name: kind.hasName ? stripExtension(file.name) : '',
    description: '',
    useCases: '',
    tags: kind.autoTags(format, type),
    usageRights: defaultUsageRights(identity.customUsageRights),
    customRights: identity.customUsageRights,
    monoVersions: [],
    rightsConfirmed: true,
  }
}

// What counts as "changed anything besides the file".
function snapshot(draft) {
  return JSON.stringify([
    draft.type,
    draft.name,
    draft.description,
    draft.useCases,
    draft.tags,
    [...draft.usageRights].sort(),
    draft.customRights,
    draft.monoVersions.map((v) => [v.id, v.name, v.fileName, v.file.size, v.previewBg]),
    draft.rightsConfirmed,
  ])
}

export default function NewLogoModal({ identity, upload, kind = ASSET_KINDS.logo, onClose, onSave }) {
  const chosenType = upload.type
  // The file can be swapped while the modal is open; everything else of the draft is kept.
  const [source, setSource] = useState({ file: upload.file, format: upload.format, width: upload.width, height: upload.height })
  const { file, format, width, height } = source
  const [swapError, setSwapError] = useState(null)
  const [draft, setDraft] = useState(() => initialDraft(identity, upload.format, kind, upload.file, chosenType))
  const [panel, setPanel] = useState(null) // 'type' | 'advanced' | 'mono' | null
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const initialSnapshot = useRef(null)
  if (initialSnapshot.current === null) initialSnapshot.current = snapshot(draft)

  const previewUrl = useObjectUrl(kind.anyFile ? null : file)
  const usedTypes = useMemo(() => usedLogoTypes(identity.logos), [identity.logos])
  const type = kind.hasType ? findLogoType(draft.type) : null
  const dirty = snapshot(draft) !== initialSnapshot.current

  function requestClose() {
    if (saving) return
    if (dirty) setConfirmOpen(true)
    else onClose()
  }

  // Esc closes the topmost layer: confirmation, then side panel, then the modal.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (confirmOpen) setConfirmOpen(false)
      else if (panel) setPanel(null)
      else requestClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  // Swaps the file with the same formats and limits as the first upload. The automatic format
  // tag follows the new format (unless the user removed it).
  async function swapFile() {
    const picked = await openFilePicker()
    if (!picked) return
    const result = validateImageFile(picked)
    if (!result.ok) {
      setSwapError(result.error)
      return
    }
    setSwapError(null)
    const size = await readImageSize(picked)
    const before = format
    const after = result.format
    setSource({ file: picked, format: after, width: size.width, height: size.height })
    if (before !== after) {
      setDraft((current) => {
        if (!current.tags.includes(before)) return current
        const tags = current.tags.includes(after)
          ? current.tags.filter((tag) => tag !== before)
          : current.tags.map((tag) => (tag === before ? after : tag))
        return { ...current, tags }
      })
    }
  }

  function saveType(typeId) {
    setDraft((current) => {
      const before = findLogoType(current.type)
      const after = findLogoType(typeId)
      let tags = current.tags
      // Keep the automatic type tag in sync, unless the user removed it.
      if (before.short !== after.short && tags.includes(before.short)) {
        tags = tags.includes(after.short)
          ? tags.filter((tag) => tag !== before.short)
          : tags.map((tag) => (tag === before.short ? after.short : tag))
      }
      return { ...current, type: typeId, tags }
    })
    setPanel(null)
  }

  function saveAdvanced(values) {
    setDraft((current) => ({ ...current, ...values }))
    setPanel(null)
  }

  function saveMono(versions) {
    setDraft((current) => ({ ...current, monoVersions: versions }))
    setPanel(null)
  }

  async function handleAdd() {
    if (!draft.rightsConfirmed || saving) return
    setSaving(true)
    setSaveError(null)
    const logo = {
      id: newId(),
      ...(kind.hasName ? { name: draft.name.trim() || file.name } : {}),
      ...(kind.hasType ? { type: draft.type } : {}),
      file,
      fileName: file.name,
      format,
      width,
      height,
      createdAt: new Date().toISOString(),
      description: draft.description.trim(),
      useCases: draft.useCases.trim(),
      tags: draft.tags,
      usageRights: draft.usageRights,
      ...(kind.hasMono ? { monoVersions: draft.monoVersions } : {}),
    }
    const known = new Set(identity.customUsageRights.map((right) => right.toLowerCase()))
    const createdRights = draft.customRights.filter((right) => !known.has(right.toLowerCase()))
    try {
      await onSave(logo, createdRights)
      onClose()
    } catch (error) {
      console.error('Could not save the logo', error)
      setSaveError(kind.hasName ? 'Não foi possível salvar o elemento' : 'Não foi possível salvar a logo')
      setSaving(false)
    }
  }

  return (
    <>
      <div
        className="modal-overlay"
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (panel) setPanel(null)
          else requestClose()
        }}
      >
        <div
          className="modal modal--logo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-logo-title"
        >
          <div className="modal__header">
            <h2 id="new-logo-title" className="modal__title">
              {kind.modalTitle}
            </h2>
            <button type="button" className="modal__close" aria-label="Fechar" onClick={requestClose}>
              <X size={24} color="#5d5d5d" weight="regular" />
            </button>
          </div>

          <div className="logo-form">
            <div className="logo-preview">
              <div className="logo-preview__box">
                {kind.anyFile ? (
                  <AssetPreview
                    file={file}
                    format={format}
                    className="logo-preview__img logo-preview__img--element"
                  />
                ) : previewUrl ? (
                  <img className="logo-preview__img" src={previewUrl} alt="" />
                ) : null}
                {kind.anyFile ? null : (
                  <button type="button" className="logo-preview__swap" aria-label="Trocar arquivo" onClick={swapFile}>
                    <ArrowsClockwise size={24} color="#ffffff" weight="regular" />
                  </button>
                )}
              </div>
              {swapError ? <p className="logo-preview__error">{swapError}</p> : null}
            </div>

            <div className="logo-rows">
              {kind.hasType ? (
                <button
                  type="button"
                  className="logo-row logo-row--divider"
                  onClick={() => setPanel('type')}
                >
                  <span className="logo-row__label">Tipo de logo</span>
                  <span className="logo-row__value">{type.label}</span>
                  <CaretRight size={20} color="#5d5d5d" weight="regular" />
                </button>
              ) : null}
              <button
                type="button"
                className="logo-row logo-row--end"
                onClick={() => setPanel('advanced')}
              >
                <span className="logo-row__value logo-row__value--auto">Avançada</span>
                <CaretRight size={20} color="#5d5d5d" weight="regular" />
              </button>
            </div>

            {kind.hasMono && draft.monoVersions.length > 0 ? (
              <MonoSummary versions={draft.monoVersions} onEdit={() => setPanel('mono')} />
            ) : null}

            {kind.hasMono ? (
              <button
                type="button"
                className="btn btn--outline btn--outline-strong"
                onClick={() => setPanel('mono')}
              >
                <span className="btn__label">Adicionar versões monocromáticas</span>
              </button>
            ) : null}
          </div>

          <div className="logo-footer">
            <button
              type="button"
              className="logo-check"
              role="checkbox"
              aria-checked={draft.rightsConfirmed}
              onClick={() => setDraft({ ...draft, rightsConfirmed: !draft.rightsConfirmed })}
            >
              {draft.rightsConfirmed ? (
                <CheckSquare size={24} color="#000000" weight="fill" />
              ) : (
                <Square size={24} color="#5d5d5d" weight="regular" />
              )}
              <span className="logo-check__label">
                Confirmo que tenho os direitos de uso desse arquivo
              </span>
            </button>
            <button
              type="button"
              className="btn btn--primary btn--wide"
              disabled={!draft.rightsConfirmed || saving}
              onClick={handleAdd}
            >
              <span className="btn__label">Adicionar</span>
            </button>
          </div>
          {saveError ? <p className="logo-save-error">{saveError}</p> : null}
        </div>
      </div>

      {kind.hasType && panel === 'type' ? (
        <TypePanel
          currentType={draft.type}
          usedTypes={usedTypes}
          onSave={saveType}
          onCancel={() => setPanel(null)}
        />
      ) : null}
      {panel === 'advanced' ? (
        <AdvancedPanel
          initial={draft}
          withName={kind.hasName}
          customRights={draft.customRights}
          onSave={saveAdvanced}
          onCancel={() => setPanel(null)}
        />
      ) : null}
      {panel === 'mono' ? (
        <MonoPanel initial={draft.monoVersions} onSave={saveMono} onCancel={() => setPanel(null)} />
      ) : null}

      {confirmOpen ? (
        <ConfirmDiscard title={kind.discardTitle} onCancel={() => setConfirmOpen(false)} onDiscard={onClose} />
      ) : null}
    </>
  )
}
