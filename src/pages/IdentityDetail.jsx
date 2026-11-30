import { Navigate, useParams } from 'react-router-dom'
import {
  AppleLogo,
  Swatches,
  TextT,
  TrademarkRegistered,
  PuzzlePiece,
} from '@phosphor-icons/react'
import ManualLink from '../components/manual/ManualLink.jsx'
import PageContainer from '../components/PageContainer.jsx'
import Breadcrumb from '../components/Breadcrumb.jsx'
import FolderCard from '../components/FolderCard.jsx'
import MagoSearch from '../components/MagoSearch.jsx'
import OutrosMenu from '../components/OutrosMenu.jsx'
import { useIdentities } from '../data/identities.jsx'
import { isFolderEmpty } from '../data/folderIcons.js'

// Folders the Mago can search (Fotografia, Tom de voz and Personalidade have no content yet).
const SEARCHABLE_FOLDERS = ['logos', 'icones', 'paleta', 'tipografia', 'elementos', 'bibliotecaDeIcones']

export default function IdentityDetail() {
  const { id } = useParams()
  const { identities, loading } = useIdentities()
  const identity = identities.find((item) => item.id === id)

  if (loading) return null
  if (!identity) return <Navigate to="/" replace />

  // The Mago only shows once the identity has something to search: an item in any folder.
  const hasItems = SEARCHABLE_FOLDERS.some((key) => !isFolderEmpty(identity, key))

  return (
    <PageContainer>
      <div className="detail-top">
        <Breadcrumb name={identity.name} to="/" />
        <ManualLink identityId={identity.id} />
      </div>

      <h1 className="detail-title">{identity.name}</h1>

      <div className="folder-row">
        <FolderCard
          Icon={TrademarkRegistered}
          color="#2acc60"
          tint="#eafbf0"
          empty={isFolderEmpty(identity, 'logos')}
          title="Logo"
          to={`/id/${identity.id}/logo`}
          description="A logo certa em cada peça"
        />
        <FolderCard
          Icon={AppleLogo}
          color="#5799db"
          tint="#eaf2fb"
          empty={isFolderEmpty(identity, 'icones')}
          title="Ícone"
          to={`/id/${identity.id}/icone`}
          description="Símbolo pronto para qualquer situação"
        />
        <FolderCard
          Icon={Swatches}
          color="#6257db"
          tint="#ebeafb"
          empty={isFolderEmpty(identity, 'paleta')}
          title="Paleta de cores"
          to={`/id/${identity.id}/paleta-de-cores`}
          description="Consistência de cor em cada criação"
        />
        <FolderCard
          Icon={TextT}
          color="#d6c25c"
          tint="#faf7eb"
          empty={isFolderEmpty(identity, 'tipografia')}
          title="Tipografia"
          to={`/id/${identity.id}/tipografia`}
          description="Fonte consistente, do título ao rodapé."
        />
        <FolderCard
          Icon={PuzzlePiece}
          color="#db5799"
          tint="#fbeaf2"
          empty={isFolderEmpty(identity, 'elementos')}
          title="Elementos"
          to={`/id/${identity.id}/elementos`}
          description="Seus padrões e ilustrações"
        />
        <OutrosMenu identity={identity} />
      </div>

      {hasItems ? <MagoSearch key={identity.id} identity={identity} /> : null}
    </PageContainer>
  )
}
