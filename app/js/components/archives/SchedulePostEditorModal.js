// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useEffect } = wp.element;
import "react-datepicker/dist/react-datepicker.css";

// NekoUI
import { NekoSelect, NekoOption, NekoTextArea, NekoTypo, NekoButton, NekoUpload, NekoIcon, NekoDatePicker } from "@neko-ui";

import { accounts, apiUrl as API, restNonce } from "@app/settings";
import { StyledSchedulePostEditorModal, blueColor, backgroundColor } from "./styled/SchedulePostEditorModal.styled";
import useSocialContext from "../context";
import { shallowEqual } from "../helpers";
import { makeErrorMessage } from "../../helpers";

const SchedulePostEditorModal = () => {
  const { selectedPost, busy, modals } = useSocialContext();
  const { updatePost, addPost, toggleModal, selectPost } = useSocialContext();
  const [editPost, setEditPost] = useState();
  const [saveDisabled, setSaveDisabled] = useState(true);

  useEffect(() => {
    setEditPost(selectedPost ? { ...selectedPost } : null);
  }, [selectedPost]);

  useEffect(() => {
    if (!selectedPost || !editPost) return;
    setSaveDisabled(!shallowEqual(selectedPost, editPost));
  }, [editPost]);

  const onSaveClick = () => {
    updatePost(editPost);
    toggleModal("editPost", false);
  };

  const onPublishNowClick = () => {
    alert("IN DEV");
    toggleModal("editPost", true);
  };

  const onDuplicateClick = () => {
    addPost(editPost);
    toggleModal("editPost", false);
  };

  const onMarkAsClick = () => {
    updatePost({ ...selectedPost, post_status: selectedPost.post_status === "draft" ? "future" : "draft" });
    toggleModal("editPost", false);
  };

  const onRemovePhoto = (thumbnail_id, thumbnail_url) => {
    if (saveDisabled) {
      setEditPost({
        ...editPost,
        thumbnail_ids: editPost.thumbnail_ids.filter((v) => v != thumbnail_id),
        thumbnail_urls: editPost.thumbnail_urls.filter(
          (v) => v != thumbnail_url
        )
      });
      return;
    }
    const newThumbnailIds = selectedPost.thumbnail_ids.filter((v) => v !== thumbnail_id);
    const newThumbnailUrls = selectedPost.thumbnail_urls.filter((v) => v != thumbnail_url);
    updatePost({ ...selectedPost, thumbnail_ids: newThumbnailIds, thumbnail_urls: newThumbnailUrls });
  };

  const onServiceChanged = (account_id) => {
    const account = accounts.find((v) => v.accountId == account_id);
    setEditPost({ ...editPost, service_type: account.type, service_id: account.serviceId, account_id });
  };

  const closeModal = () => {
    toggleModal('editPost', false);
    selectPost(null);
  }

  const disabled = !editPost?.id && busy;

  if (!selectedPost || !editPost) {
    return null;
  }

  return (
    <StyledSchedulePostEditorModal id="neko-modal-edit-post" className={editPost.service_type} isOpen={modals.editPost} onRequestClose={closeModal}>
      <div className="header">
        <NekoTypo h1>Edit the Post</NekoTypo>
      </div>
      <div className="body">
        <div className="left-content">
          <NekoDatePicker selected={new Date(editPost.post_date)} onChange={(v) => setEditPost({ ...editPost, post_date: v })}
            dateFormat="yyyy/MM/dd HH:mm" minDate={new Date()} showTimeInput />
          <NekoSelect name='sclegn-service' className="service" scrolldown={true} onChange={onServiceChanged} value={editPost.account_id}>
            {accounts.map((v) => <NekoOption id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
          </NekoSelect>
          <NekoTextArea name='sclegn-post-content' className="content" textAreaStyle={{ backgroundColor: 'white' }}
            value={editPost.post_content} onChange={(v) => setEditPost({ ...editPost, post_content: v })} />
        </div>
        <div className="right-content">
          <div className="thumbnail-container">
            {editPost.thumbnail_urls.map((thumbnail_url, i) => (
              <div className="thumbnail">
                <img src={thumbnail_url} onClick={() => toggleModal('selectPhoto', true)} />
                <div className="remove-button" onClick={() => onRemovePhoto(editPost.thumbnail_ids[i + 1], thumbnail_url)}>
                  <NekoIcon icon="close" color="white" />
                </div>
              </div>
            ))}
            {editPost.thumbnail_urls.length <= 4 && (
              <NekoUpload accept='image/jpeg' className="upload" height="80px" width="80px"
                onSuccess={(res) =>
                  setEditPost({
                    ...editPost,
                    thumbnail_ids: [...editPost.thumbnail_ids, res.data.thumbnail_id],
                    thumbnail_urls: [...editPost.thumbnail_urls, res.data.thumbnail_url],
                  })
                }
                onFailure={(e) => alert(makeErrorMessage(e))}
                apiUrl={`${API}/upload_image`}
                apiConfig={{ nonce: restNonce }}
                onClick={() => toggleModal('selectPhoto', true)}
              />
            )}
          </div>
          <div className="button-group">
            <NekoButton className="button mark-as-ready" color={blueColor} disabled={disabled} onClick={onMarkAsClick}>
              Mark as {selectedPost.post_status === "draft" ? "Ready" : "Draft"}
            </NekoButton>
            <NekoButton className="button duplicate" color={blueColor} disabled={disabled} onClick={onDuplicateClick}>
              Duplicate
            </NekoButton>
          </div>
        </div>
      </div>
      <div className="footer">
        <NekoButton className="button danger" disabled={disabled} onClick={() => toggleModal("deletePost", true)}>
          Delete
        </NekoButton>
        <NekoButton className="button publish" color={blueColor} disabled={disabled} onClick={onPublishNowClick}>
          Publish Now
        </NekoButton>
        <NekoButton className="button save" color={backgroundColor} disabled={saveDisabled} onClick={onSaveClick}>
          Save
        </NekoButton>
      </div>
    </StyledSchedulePostEditorModal>
  );
};

export { SchedulePostEditorModal };
```