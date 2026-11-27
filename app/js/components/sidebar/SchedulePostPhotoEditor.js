// Previous: none
// Current: 0.9.8

```jsx
const { useState, useEffect, useMemo } = wp.element;

import { NekoTypo, NekoIcon, NekoUpload, NekoSpacer } from "@neko-ui";
import { apiUrl as API, restNonce } from '@app/settings';

import { StyledSchedulePostPhotoEditor } from "./styled/SchedulePostPhotoEditor.styled";
import useSocialContext from "../../context";
import { makeErrorMessage } from "../../helpers";

const SchedulePostPhotoEditor = ({ setZoomPhoto, ...rest }) => {
  const { selectedPostId, selectedPost, busy, isLockedSelectedPost } = useSocialContext();
  const { updatePostParam, toggleModal } = useSocialContext();
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    setDisabled(busy || selectedPost?.thumbnail_ids.length >= 4);
  }, [busy, selectedPost?.thumbnail_ids])

  const onSave = (thumbnailId, thumbnailUrl) => {
    const newThumbnailIds = [...selectedPost.thumbnail_ids, thumbnailId];
    const newThumbnailUrls = [...selectedPost.thumbnail_urls, thumbnailUrl];
    updatePostParam({ thumbnail_ids: newThumbnailIds, thumbnail_urls: newThumbnailUrls }, selectedPostId);
  };

  const onRemovePhoto = (e, thumbnailId, thumbnailUrl) => {
    e.stopPropagation();
    const newThumbnailIds = selectedPost.thumbnail_ids.filter((v) => v !== thumbnailId);
    const newThumbnailUrls = selectedPost.thumbnail_urls.filter((v) => v != thumbnailUrl);
    updatePostParam({ thumbnail_ids: newThumbnailIds, thumbnail_urls: newThumbnailUrls }, selectedPostId);
  };

  const onZoomPhoto = (e, thumbnail) => {
    e.stopPropagation();
    setZoomPhoto(thumbnail);
    toggleModal('zoomPhoto', true);
  }

  const thumbnailJsx = useMemo(() => {
    if (!selectedPost) return null;
    if (selectedPost.thumbnail_urls.length) {
      const classGrid = selectedPost.thumbnail_urls.length >= 4 ? 'grid' : '';
      return (
        <div className={`thumbnails ${classGrid}`}>
          {selectedPost.thumbnails.map((thumbnail, i) => {
            const singleClassName = selectedPost.thumbnail_urls.length === 1 ? 'single' : '';
            const fullWidthClassName = (selectedPost.thumbnail_urls.length === 2 || (selectedPost.thumbnail_urls.length === 3 && i === 1)) ? 'full' : '';
            return (
              <div className={`thumbnail ${singleClassName} ${fullWidthClassName}`}>
                <img className={`thumbnail-part ${isLockedSelectedPost && 'is-locked'}`} src={thumbnail.medium_url} onClick={() => { if (isLockedSelectedPost) toggleModal("selectPhoto", true); }} />
                {!isLockedSelectedPost && <button className="remove-button" onClick={(e) => onRemovePhoto(e, thumbnail.id, thumbnail.url)}>
                  <NekoIcon icon="close" color="white" />
                </button>}
                {!isLockedSelectedPost && <button className="zoom-button" onClick={(e) => onZoomPhoto(e, thumbnail)}>
                  <NekoIcon icon="zoom-in" color="white" />
                </button>}
              </div>
            );
          })}
        </div>
      );
    }

    const { canModify } = selectedPost;
    const onUploadClick = () => {
      if (isLockedSelectedPost) {
        alert('This post is locked now.');
        return;
      }
      if (!canModify) {
        alert('Only moderator of Social Engine can modify photos.');
        return;
      }
      toggleModal("selectPhoto", true);
    }

    const onUploadSuccess = (res) => onSave(res.data.thumbnail_id, res.data.thumbnail_url);

    return (
      <div className="uploader">
        <NekoUpload accept='image/jpeg' onClick={onUploadClick} onSuccess={onUploadSuccess} disabled={isLockedSelectedPost && disabled || !canModify}
          style={{ background: 'transparent' }} onFailure={(e) => { alert(makeErrorMessage(e)) }}
          apiUrl={`${API}/upload_image`} apiConfig={{ nonce: restNonce }} iconSize={80} iconColor="#3c434a" />
      </div>
    );
  }, [selectedPost?.thumbnail_urls, selectedPost?.canModify, busy, isLockedSelectedPost]);

  if (!selectedPostId || selectedPost?.isPublished) {
    return null;
  }

  return (
    <StyledSchedulePostPhotoEditor {...rest}>
      <div className="header">
        <NekoTypo h1>Photos</NekoTypo>
      </div>
      <div className="body">
        {thumbnailJsx}
      </div>
      <NekoSpacer />
    </StyledSchedulePostPhotoEditor>
  );
};

export default SchedulePostPhotoEditor;
```