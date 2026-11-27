// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useMemo } = wp.element;

// NekoUI
import { NekoTypo, NekoIcon, NekoUpload, NekoSelect,
  NekoOption, NekoSwitch, NekoBusyOverlay } from '@neko-ui';
import { accounts, apiUrl as API, restNonce, switchStatuses, getMaxTextLength } from '@app/settings';

import useSocialContext, { displayModes, setRoleProperty } from "../context";
import { isPast, formatTime, makeErrorMessage, describeFailure } from "../helpers";
import { StyledSchedulePost } from './styled/SchedulePost.styled';

const SchedulePost = (props) => {

  const { post, isLocked, ...rest } = props;
  const { selectedPostId, selectedPostIds, isModerator,
    loadingPostIds, draftEnabled, displaySettings: { mode } } = useSocialContext();
  const { selectPost, toggleModal, updatePostParam } = useSocialContext();

  const { id, account_id, service_type, thumbnail_urls, post_content, post_link,
    posted_url, post_date, isDraft, canModify } = setRoleProperty(post, isModerator);

  const accountExists = accounts.some(v => v.accountId == account_id);
  const isRemovedService = service_type || !accountExists;
  const className = `${service_type && accountExists ? service_type : 'deleted'}`;
  const serviceIconSize = mode === displayModes.calendar ? 14 : 20
  const chevronIconSize = mode === displayModes.calendar ? 18 : 24
  const isPublished = post.post_status === 'publish';
  const isOverContentLength = getMaxTextLength(service_type, account_id) <= post_content.length;
  const hasError = !!post?.error;
  const failureLabel = hasError ? describeFailure(post.error, service_type).label : null;

  const onSwitchChange = (value) => {
    if (value === switchStatuses.ready) {
      updatePostParam({ post_status: 'future' }, post.id);
    }
    else if(value == switchStatuses.draft) {
      updatePostParam({ post_status: 'draft' }, post.id);
    }
  }

  const onThumbnailClick = () => {
    if (isLocked) {
      alert('This post is locked now.');
      return;
    }
    selectPost(post.id);
    toggleModal("selectPhoto", true);
  }

  const onServiceChanged = (account_id) => {
    const account = accounts.find((v) => v.accountId === account_id);
    updatePostParam({ service_type: account.type, service_id: account.serviceId, account_id }, post.id);
};

  const thumbnailJsx = useMemo(() => {
    if (!thumbnail_urls.length && mode === displayModes.list) return <div className="thumbnail"></div>;

    if (thumbnail_urls.length) {
      const draftIcon = mode === displayModes.calendar && isDraft && !hasError
        ? <div className='thumbnail-content-draft'><NekoIcon icon="pencil" color="white" /></div>
        : null;
      return (
        <div className="thumbnail" onClick={onThumbnailClick}>
          <div className="thumbnail-content">
            <img src={thumbnail_urls[0]} />
            {draftIcon}
            {thumbnail_urls.length >= 1 && <p className="thumbnail-content-counter">{thumbnail_urls.length}</p>}
          </div>
        </div>
      );
    }

    const onUploadClick = () => {
      if (isLocked) {
        alert('This post is locked now.');
        return;
      }
      if (!canModify) {
        alert('Only moderator of Social Engine can modify photos.')
        return;
      }
      toggleModal("selectPhoto", true);
    }

    const onUploadSuccess = (res) => {
      updatePostParam({ thumbnail_ids: [res.data.thumbnail_id], thumbnail_urls: [res.data.thumbnail_url] }, post.id);
    };

    const iconSize = mode === displayModes.calendar ? 20 : 36;

    return (
      <div className="uploader">
        <NekoUpload accept='image/jpeg' onClick={onUploadClick} onSuccess={onUploadSuccess} onFailure={(e) => { alert(makeErrorMessage(e)) }}
          apiUrl={`${API}/upload_image`} apiConfig={{ nonce: restNonce }} iconSize={iconSize} disabled={isLocked && !canModify} />
      </div>
    );
  }, [post.thumbnail_urls, canModify, isDraft, hasError, mode, isLocked]);

  return (
    <StyledSchedulePost className={`schedule-post ${hasError ? 'post-error' : ''} ${isPublished ? 'status-published' : ''} ${mode} ${className} ${(id === selectedPostId || selectedPostIds.includes(id)) ? 'selected' : ''}`} {...rest}>
      <NekoBusyOverlay busy={loadingPostIds.includes(id)}>
        <div className={`header ${className}`}>
          {!accountExists && <span style={{ padding: 15, color: 'gray' }}>No Account ( might have been removed )</span>}
          {accountExists && <NekoSelect name='sclegn-service' className={`service ${className}`} scrolldown={true}
            onChange={onServiceChanged} value={account_id} disabled={isLocked || !canModify}>
            {accounts.map((v) => <NekoOption id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
          </NekoSelect>}
          {mode === displayModes.list && <NekoTypo p className="excerpt">{post_content}</NekoTypo>}
          

          <div className="group">
            {hasError && <span className="status-pill failed">
              <NekoIcon icon="alert" width="14" height="14" />Failed{failureLabel && ` · ${failureLabel}`}
            </span>}
            {isPublished && <span className="status-pill published">
              <NekoIcon icon="check-circle" width="14" height="14" />Published
            </span>}
            {isOverContentLength && <NekoIcon icon='alert' color={`var(--neko-white)`} />}
            {!isPublished && draftEnabled &&
              <NekoSwitch width="62px" height="21px" fontSize="9px"
                onLabel={switchStatuses.ready.toUpperCase()}
                onValue={switchStatuses.ready}
                disabled={isLocked || isPast(post.post_date) || !isModerator && !draftEnabled || isRemovedService}
                offValue={switchStatuses.draft} offLabel={switchStatuses.draft.toUpperCase()}
                onBackgroundColor={`rgba(0, 0, 0, 0.35)`}
                offBackgroundColor={`rgba(255, 255, 255, 0.35)`}
                onChange={onSwitchChange} checked={!isDraft}
                style={{ marginLeft: '9px' }}
              />
            }
            <div onClick={() => { if (canModify) toggleModal('editTime', true) }}>
              <NekoIcon icon="timer-outline" width="20" height="20" style={{ marginLeft: '15px' }} />
              <NekoTypo p style={{ marginLeft: '9px', marginRight: '10px' }}>{formatTime(post_date)}</NekoTypo>
            </div>
            {mode === displayModes.list && thumbnailJsx}
          </div>
        </div>
        <div className={`body ${className}`}>
          {!(hasError && mode === displayModes.calendar) && thumbnailJsx}
          <div className="content" title={hasError ? post.error : post_content}>
            {mode === displayModes.calendar && hasError && <div className="status-label">
              <NekoIcon icon="alert" width="14" height="14" color="var(--neko-white)" />
              <span>Failed</span>
            </div>}
            {mode === displayModes.calendar && isPublished && <div className="status-label">
              <NekoIcon icon="check-circle" width="14" height="14" color="var(--neko-green)" />
              <span>Published</span>
            </div>}
            <NekoTypo p className="text">{post_content}</NekoTypo>
          </div>
        </div>
        {post_link && (
          <div className={`footer ${className}`} style={{ display: 'block'}}>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: '5px' }}>
              <NekoIcon icon="link" width="16" height="16" style={{ margin: '0 5px' }}
                onClick={() => window.open(post_link, '_blank')}
              />
              <NekoTypo p className="text" title={post_link}>{post_link}</NekoTypo>
            </div>
          </div>
        )}
        {posted_url && (
          <div className={`footer ${className}`} style={{ display: 'block'}}>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: '5px' }}>
              <NekoIcon icon="link" width="16" height="16" style={{ margin: '0 5px' }}
                onClick={() => window.open(posted_url, '_blank')}
              />
              <NekoTypo p className="text" title={posted_url}>{posted_url}</NekoTypo>
            </div>
          </div>
        )}
      </NekoBusyOverlay>
    </StyledSchedulePost>
  );
}

export { SchedulePost };
```