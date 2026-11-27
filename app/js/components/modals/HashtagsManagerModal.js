// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useState, useCallback } = wp.element;

// NekoUI
import { NekoModal, NekoBusyOverlay, NekoTypo, NekoButton, NekoSettings, NekoInput } from '@neko-ui';
import useSocialContext from "../../context";
import { StyledHashtagsManager } from '../styled/HashtagsManager.styled';
import { makeUniqueId } from '../../helpers';

const getUniqueId = () => makeUniqueId('hgid');

const HashtagsManagerModal = ({ onSelectClick }) => {
  const { busy, modals, hashtagsGroups } = useSocialContext(); // Context values
  const { toggleModal, updateOption } = useSocialContext(); // Context actions

  const [editMode, setEditMode] = useState(false);
  const [hashtagsGroup, setHashtagGroup] = useState({ id: getUniqueId(), name: '', hashtags: ''});

  const customButtons = editMode
    ? <NekoButton onClick={() => setEditMode(false)}>Cancel</NekoButton>
    : <NekoButton style={{ marginRight: 'auto' }} onClick={() => { setHashtagGroup({ id: getUniqueId(), name: '', hashtags: ''}); setEditMode(true); }}>Create a new hashtag group</NekoButton>;

  const onUpdate = useCallback(() => {
    const currentHashtagGroups = hashtagsGroups.filter(v => hashtagsGroup.id !== v.id);
    updateOption('hashtags_groups', [...currentHashtagGroups, hashtagsGroup]);
    setEditMode(false);
  }, [hashtagsGroups, hashtagsGroup, updateOption]);

  const onDelete = useCallback((id) => {
    const newHashtagGroups = hashtagsGroups.filter(v => v.id !== id);
    updateOption('hashtags_groups', newHashtagGroups);
  }, [hashtagsGroups, updateOption]);

  return (
    <NekoModal isOpen={modals.hashtagsManager}
      onRequestClose={() => toggleModal('hashtagsManager', false)}
      id="neko-modal-hashtags-manager"
      title="Hashtags Manager"
      contentWidth="750px"
      content={
        <StyledHashtagsManager>
          <NekoBusyOverlay busy={busy}>
            {editMode
              ? <div className='hashtags-manager-editor'>
                  <NekoSettings title="Name"><NekoInput name='sclegn-hashtag-group-name' value={hashtagsGroup.name} onBlur={(value) => setHashtagGroup({...hashtagsGroup, name: value})} /></NekoSettings>
                  <NekoSettings title="Hashtags"><NekoInput name='sclegn-hashtag-group-hashtags' value={hashtagsGroup.hashtags} onBlur={(value) => setHashtagGroup({...hashtagsGroup, hashtags: value})} /></NekoSettings>
                  <NekoButton className='add-button' onClick={onUpdate}>Save</NekoButton>
                </div>
              : <ul className='hashtags-manager-list'>
                  {hashtagsGroups.map(v =>
                    <li key={v.id} className='hashtags-manager-list-item'>
                      <div>
                        <NekoTypo p className='hashtags-group-name'>{v.name}</NekoTypo>
                        <NekoTypo p>{v.hashtags}</NekoTypo>
                      </div>
                      <div>
                        <NekoButton onClick={() => { setHashtagGroup({...v}); setEditMode(true); }}>Edit</NekoButton>
                        <NekoButton className='danger' onClick={() => onDelete(v.id)}>Delete</NekoButton>
                        <NekoButton onClick={() => { onSelectClick(v.hashtags); toggleModal('hashtagsManager', false); }}>Insert</NekoButton>
                      </div>
                    </li>
                  )}
                </ul>
            }
          </NekoBusyOverlay>
        </StyledHashtagsManager>
      }
      customButtons={<>{customButtons}{!editMode && <NekoButton onClick={() => { toggleModal('hashtagsManager', false); }}>Close</NekoButton>}</>}
      customButtonsPosition="left"
    />
  );
};

export default HashtagsManagerModal;
