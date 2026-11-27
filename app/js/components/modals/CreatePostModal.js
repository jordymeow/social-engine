// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useEffect, useCallback } = wp.element;

// NekoUI
import {
  NekoInput, NekoBusyOverlay, NekoSelect, NekoOption, NekoSwitch, NekoIcon, NekoTypo,
  NekoUpload, NekoTextArea, NekoButton, nekoFetch, NekoAccordions, NekoAccordion, NekoMessage
} from '@neko-ui';
import { accounts, apiUrl as API, restNonce, switchStatuses, getMaxTextLength } from '@app/settings';
import { formatTime, formatDate, getDayKeyFromDate, makeErrorMessage } from "../../helpers";
import useSocialContext, { postStatuses } from "../../context";
import { StyledSchedulePost } from '../styled/SchedulePost.styled';
import { textAreaBackgroundColor, textAreaBorderColor, snsColors } from "../styled/Common.styled";
import { StyledNekoModal } from './styled/CreatePostModal.styled';
import { set } from 'date-fns';

const CreatePostModal = () => {
  const { modals, selectedPostId, selectedPost, defaults, draftEnabled, filterBy, aiSuggestions, hashtags } = useSocialContext();
  const { toggleModal, addPost, selectPostAsDraft, publishNow } = useSocialContext();

  const [busy, setBusy] = useState(false);
  const [posts, setPosts] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [basePost, setBasePost] = useState(selectedPost);
  const defaultStatus = draftEnabled ? postStatuses[filterBy] : postStatuses.future;
  const isServiceSelected = useCallback((accountId) => accounts.some(v => accountId == v.accountId), [posts]);

  const hasNoSelectedService = !posts.every(post => isServiceSelected(post.account_id));

  useEffect(() => {
    if (selectedPostId || !selectedPost) {
      setPosts([]);
      return;
    }
    if (posts.length) {
      return;
    }
    setBasePost(selectedPost);
    setPosts([selectedPost]);
  }, [selectedPostId, selectedPost]);

  useEffect(() => {
    if (!selectedPost || editingIndex == null) {
      return;
    }

    const isPostDateChanged = selectedPost?.post_date !== posts[editingIndex]?.post_date;
    const selectedThumbnailIds = selectedPost?.thumbnail_ids;
    const currentThumbnailIds = posts[editingIndex]?.thumbnail_ids;
    const isThumbnailIdsChanged = selectedThumbnailIds?.length !== currentThumbnailIds?.length
      || selectedThumbnailIds.some(v => !currentThumbnailIds.includes(v));
    if (!isPostDateChanged && !isThumbnailIdsChanged) {
      return;
    }

    const newPost = selectedPost;
    const newPosts = [...posts];
    newPosts[editingIndex] = newPost;
    setPosts(newPosts);
    setEditingIndex(null);
  }, [selectedPost?.post_date, selectedPost?.thumbnail_ids, editingIndex, posts]);

  const onServiceClicked = useCallback((account) => {
    if (posts.some(v => v.account_id === account.accountId)) {
      const newPosts = posts.filter(v => v.account_id !== account.accountId);
      if (!newPosts.length) {
        newPosts.push(basePost);
      }
      setPosts(newPosts);
      return;
    }
    const newPost = { ...posts[0], service_type: account.type, service_id: account.serviceId, account_id: account.accountId };
    if (posts.length === 1 && !isServiceSelected(posts[0].account_id)) {
      const newPosts = [...posts];
      newPosts[0] = newPost;
      setPosts(newPosts);
      return;
    }
    const newPosts = [...posts, newPost];
    setPosts(newPosts);
  }, [posts]);

  const updatePost = useCallback((newParams, index) => {
    const post = posts[index];
    if (!post) return;

    const newPosts = [...posts];
    newPosts[index] = { ...post, ...newParams };
    setPosts(newPosts);
  }, [posts]);

  const onServiceChanged = useCallback((accountId, index) => {
    const post = posts[index];
    const account = accounts.find((v) => v.accountId === accountId);
    const currentDefaultContent = defaults?.find(v => v.accountId === post.account_id)?.postContent;
    const newPostContent = post.post_content === currentDefaultContent
      ? defaults?.find(v => v.accountId === accountId)?.postContent
      : post.post_content;
    updatePost({ post_content: newPostContent, service_type: account.type, service_id: account.serviceId, account_id: accountId }, index);
  }, [defaults, posts, updatePost]);

  const onSwitchChange = useCallback((value, index) => {
    let postStatus = defaultStatus;
    if (value === switchStatuses.ready) {
      postStatus = 'future';
    } else if (value === switchStatuses.draft) {
      postStatus = 'draft';
    }
    updatePost({ post_status: postStatus }, index);
  }, [updatePost]);

  const toggleEditTimeModal = useCallback((index) => {
    setEditingIndex(index);
    selectPostAsDraft(posts[index]);
    toggleModal('editTime', true);
  }, [posts]);

  const onThumbnailClick = useCallback((index) => {
    setEditingIndex(index);
    selectPostAsDraft(posts[index]);
    toggleModal("selectPhoto", true);
  }, [posts]);

  const onPostContentChange = useCallback((post_content, index) => {
    updatePost({ post_content }, index);
  }, [updatePost]);

  const thumbnailJsx = useCallback((post, index) => {
    if (!post) return null;

    if (post.post_link && post.service_type === 'facebook') {
      return (
        <div className="thumbnail" onClick={() => alert('You cannot upload a thumbnail when you have an embedded link.')} style={{ marginRight: 0 }}>
          <div className="thumbnail-content disabled">
            {post.thumbnail_urls[0] && <img src={post.thumbnail_urls[0]} />}
            {!post.thumbnail_urls[0] && <div className="thumbnail-content-placeholder">
              <NekoIcon icon="image-off-outline" width="20" height="20" />
            </div>
            }
            {post.thumbnail_urls.length >= 1 && <p className="thumbnail-content-counter">{post.thumbnail_urls.length}</p>}
          </div>
        </div>
      );
    }

    if (post.thumbnail_urls?.length) {
      return (
        <div className="thumbnail" onClick={() => onThumbnailClick(index)} style={{ marginRight: 0 }}>
          <div className="thumbnail-content">
            <img src={post.thumbnail_urls[0]} />
            {post.thumbnail_urls.length > 1 && <p className="thumbnail-content-counter">{post.thumbnail_urls.length}</p>}
          </div>
        </div>
      );
    }

    const onUploadSuccess = (res, index) => {
      updatePost({ thumbnail_ids: [res.data.thumbnail_id], thumbnail_urls: [res.data.thumbnail_url] }, index);
    };

    return (
      <div className="uploader">
        <NekoUpload accept='image/jpeg' onClick={() => onThumbnailClick(index)} onSuccess={(res) => onUploadSuccess(res, index)} onFailure={(e) => { alert(makeErrorMessage(e)) }}
          apiUrl={`${API}/upload_image`} apiConfig={{ nonce: restNonce }} iconSize={56}
          style={{ borderRadius: '5px', overflow: 'hidden' }}
          />
      </div>
    );
  }, [onThumbnailClick, updatePost]);

  const aiApplySuggestion = useCallback(async (suggestion, index) => {

    setBusy(true);

    const currentCaption = posts[index].post_content;
    const res = await nekoFetch(`${API}/ai_format_suggestion`, {
      method: 'POST',
      nonce: restNonce,
      json: {
        suggestion: suggestion,
        currentCaption: currentCaption || '',
      }
    });

    if (res.success) {
      const newPostContent = currentCaption ? `${posts[index].post_content} [🤖 AI Engine]: ${res.data}` : res.data;
      updatePost({ post_content: newPostContent }, index);
    } else {
      alert(res.data);
    }

    setBusy(false);
  }, [posts, updatePost]);

  const aiGenerateSuggestions = useCallback(async (index) => {
    const post = posts[index];
    if (!post) return;

    setBusy(true);


    const res = await nekoFetch(`${API}/ai_suggestions`, {
      method: 'POST',
      nonce: restNonce,
      json: {
        selectedPhotos: post.thumbnail_ids || [],
        socialPostType: post.service_type,
        postContent: post.post_content || '',
      }
    });

    if (res.success) {

      if (res.error) {
        alert(res.error);
      }

      if (res.data) {
        updatePost({ post_ai_suggestions: res.data }, index);
      }

    } else {
      alert("There was an error fetching AI suggestions.");
      console.error(res);
    }


    setBusy(false);
  }, [posts, updatePost]);

  const aiSuggestionsJsx = useCallback((post, postIndex) => {
    if (!post.post_ai_suggestions) return null;

    return (
      post.post_ai_suggestions.map((suggestion, i) => {
        return (
          <NekoAccordions>
            <NekoAccordion key={i} title={"AI Suggestion"} style={{ padding: '10px' }} >
              <NekoTypo p dangerouslySetInnerHTML={{ __html: suggestion }}></NekoTypo>
              <NekoButton onClick={() => aiApplySuggestion(suggestion, postIndex)} style={{ marginTop: '10px' }}>Apply Suggestion</NekoButton>
            </NekoAccordion>
          </NekoAccordions>
        );
      }
      ));
  });

  const onClose = useCallback(() => {
    toggleModal('createPost', false);
    setTimeout(() => {
      setPosts([]);
      setEditingIndex(null);
      setBasePost(null);
    }, 300);
  }, []);

  const onScheduleClick = useCallback(async () => {
    onClose();

    setTimeout(async () => {
      const tasks = posts.map(async (post) => await addPost(post));
      await Promise.all(tasks);
    }
      , 100);

  }, [posts, onClose]);

  const onPublishNow = useCallback(async () => {
    onClose();

    setTimeout(async () => {
      const tasks = posts.map(async (post) => {
        const newPostId = await addPost(post);
        if (draftEnabled && post.post_status === 'draft') return newPostId;

        if (newPostId) await publishNow(newPostId);
        return newPostId;
      });
      await Promise.all(tasks);
    }
      , 100);

  }, [posts, onClose]);

  if (!posts.length) return null;

  return (
    <StyledNekoModal isOpen={modals.createPost}
      onRequestClose={onClose}
      id="neko-modal-create-post"
      contentWidth="750px"
      content={
        <div style={{ maxHeight: 'calc(90vh - 200px)', overflowY: 'auto' }}>
          <div style={{ marginBottom: '8px' }}>
            {accounts.map(v => <NekoButton icon={v.type} onClick={() => onServiceClicked(v)}

              color={posts.some(post => post.account_id === v.accountId) ? snsColors[v.type] : 'disabled-color'} rounded />)}
          </div>
          {posts.map((post, i) => {
            const className = post?.service_type ?? 'none';
            const maxLength = getMaxTextLength(post?.service_type, post?.account_id);

            if (post.post_content && post.post_content.length >= maxLength) {
              post.post_content = post.post_content.substring(0, maxLength - 3);
              post.post_content += '...';
            }

            if( className === 'none' ) { 
              return <NekoMessage type="warning" style={{ marginTop: '20px' }}>Please select a service for this post.</NekoMessage>
            }

            const embeddedLink = ['facebook', 'pinterest'].includes(post?.service_type);

            return (
              <>
                <StyledSchedulePost className={`schedule-post create-post-modal ${className}`}>
                  <NekoBusyOverlay busy={busy}>
                    <div className={`header ${className}`}>
                      <NekoSelect name='sclegn-service' className={`service ${className}`} scrolldown={true} onChange={(v) => onServiceChanged(v, i)} value={post.account_id} disabled={isServiceSelected(post.account_id)}>
                        {accounts.map((v) => <NekoOption id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
                      </NekoSelect>
                      <div className="group">
                        <NekoSwitch width="62px" height="21px" fontSize="9px" onLabel={switchStatuses.ready.toUpperCase()} onValue={switchStatuses.ready}
                          offValue={switchStatuses.draft} offLabel={switchStatuses.draft.toUpperCase()} onBackgroundColor={`rgba(0, 0, 0, 0.35)`}
                          offBackgroundColor={`rgba(255, 255, 255, 0.35)`} onChange={(v) => onSwitchChange(v, i)} checked={post.post_status !== 'draft'} />
                        <div onClick={() => toggleEditTimeModal(i)}>
                          <NekoIcon icon="timer-outline" width="20" height="20" style={{ marginLeft: '15px' }} />
                          <NekoTypo p style={{ marginLeft: '9px', marginRight: '10px' }}>{formatTime(post.post_date)}</NekoTypo>
                        </div>
                        {aiSuggestions && (
                          <div onClick={() => aiGenerateSuggestions(i)} style={{ cursor: 'pointer' }}>
                            <NekoIcon icon="wand" width="20" height="20" style={{ marginLeft: '15px' }} />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className={`body ${className}`}>
                      {thumbnailJsx(post, i)}
                      <div style={{ width: '100%', marginRight: '151px' }}>
                        <NekoTextArea name='sclegn-post-content' rows={5} style={{ width: '100%' }} value={post.post_content}
                          textAreaStyle={{ backgroundColor: textAreaBackgroundColor, border: `1px solid ${textAreaBorderColor}`, height: className == 'facebook' ? 150 : 190 }}
                          onChange={(v) => onPostContentChange(v, i)} maxLength={maxLength} avoidOnEnterWithShift countable />
                        {hashtags && hashtags.length >= 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                            {hashtags.map((tag, tagIndex) => (
                              <NekoButton
                                key={tagIndex}
                                onClick={() => {
                                  const currentContent = post.post_content || '';
                                  const newContent = currentContent ? `${currentContent} ${tag}` : tag;
                                  onPostContentChange(newContent, i);
                                }}
                                style={{ padding: '4px 8px', fontSize: '12px' }}
                              >
                                {tag}
                              </NekoButton>
                            ))}
                          </div>
                        )}
                        {embeddedLink &&
                          <NekoInput name='sclegn-post-link' placeholder='(Optional) Insert a link to be embedded.' style={{ width: '100%' }} value={post.post_link}
                            onChange={(v) => updatePost({ post_link: v }, i)} />
                        }
                      </div>
                    </div>
                    <div style={{ height: '24px', display: 'flex', flexDirection: 'row', marginTop: 3 }}>
                      <NekoTypo style={{ marginLeft: '10px', color: 'rgba(255, 255, 255, 0.6)' }}>Will be published on </NekoTypo>
                      <NekoTypo style={{ marginLeft: '10px', textTransform: 'capitalize', color: 'white' }}>{formatDate(post.post_date)} {formatTime(post.post_date)} {getDayKeyFromDate(post.post_date)}</NekoTypo>
                      <NekoTypo style={{ marginLeft: '10px', color: 'rgba(255, 255, 255, 0.6)' }}> if scheduled. </NekoTypo>
                    </div>
                  </NekoBusyOverlay>
                </StyledSchedulePost>
                {aiSuggestionsJsx(post, i)}
              </>
            );
          })}
        </div>
      }

      customButtons={
        <>
          <NekoButton onClick={onScheduleClick} disabled={busy || hasNoSelectedService} style={{ marginRight: '4px' }}>Schedule Post</NekoButton>
          <NekoButton onClick={onPublishNow} disabled={busy || hasNoSelectedService} style={{ marginRight: '4px' }}>{draftEnabled ? 'Save Draft' : 'Publish Now'}</NekoButton>
          <NekoButton onClick={onClose} disabled={busy}>Cancel</NekoButton>
        </>
      }

      customButtonsPosition="left"
    />
  );
};

export default CreatePostModal;
```