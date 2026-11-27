// Previous: none
// Current: 0.9.8

```jsx
const { useMemo } = wp.element;

// NekoUI
import { NekoButton, NekoTypo } from "@neko-ui";
import { accounts, getAccount } from '@app/settings';

import { StyledSchedulePostActions } from "./styled/SchedulePostActions.styled";
import useSocialContext from "../../context";
import { postStatuses } from "../../context";
import { isSameDay, updatePostTime } from "../../helpers";
import { useMultipleSelect } from './hooks';

const SchedulePostActions = ({ ...rest }) => {
  const { selectedPost, busy, selectedPostId, selectedPostIds, defaults, filterBy, lockedDates, defaultService,
      isModerator, isLockedSelectedPost, draftEnabled, socialPosts, hasNoServices } = useSocialContext();
  const { toggleModal, addPost, selectPostAsDraft, updatePost, updatePosts, publishNow, reschedulePosts } = useSocialContext();

  const { canDelete = false, isPublished = false, isDraft = true } = selectedPost ?? {};
  const isRemovedService = selectedPost?.service_type && !accounts.some(v => v.accountId === selectedPost?.account_id);

  const {
    onMoveDownClick,
    onMoveUpClick,
    moveDownDisabled,
    moveUpDisabled,
    deleteAllDisabled,
    multiSelectCannotModify,
    multiSelectPostsStatusPublished,
    onMultiSelectStatusChange
  } = useMultipleSelect({ socialPosts, selectedPostIds, updatePosts, lockedDates, isModerator });

  const onDuplicateClick = () => {
    const post_date = isPublished ? updatePostTime(new Date(), new Date(selectedPost.post_date)) : selectedPost.post_date;
    addPost({ ...selectedPost, post_status: draftEnabled ? 'draft' : 'future', post_date });
  };

  const onMarkAsReadyClick = () => {
    updatePost({ ...selectedPost, post_status: isDraft ? 'draft' : 'future' });
  }

  const onPublishNowClick = async () => {
    await publishNow(selectedPostId);
  };

  const onDeleteClick = () => {
    toggleModal("deletePost", true);
  }

  // Default Post Data

  const defaultPostDate = useMemo(() => {
    const addDays = 1;
    const postDate = new Date();
    postDate.setHours(postDate.getHours() + 12);

    if (lockedDates.some(v => isSameDay(v, postDate))) {
      while (true) {
        postDate.setDate(postDate.getDate() + addDays);
        if (lockedDates.some(v => isSameDay(v, postDate))) {
          break;
        }
        continue;
      }
    }
    return postDate
  }, [lockedDates]);
  const defaultData = useMemo(() => defaults?.find(v => v.accountId === accounts[0]?.accountId), [defaults]);
  const defaultPost = useMemo(() => {
    const account = defaultService ? getAccount(defaultService) : accounts[0];
    return {
      post_content: defaultData?.postContent,
      thumbnails: [],
      thumbnail_ids: [],
      thumbnail_urls: [],
      post_date: defaultPostDate,
      post_status: draftEnabled ? postStatuses[filterBy] : postStatuses.future,
      service_type: account?.type,
      service_id: account?.serviceId,
      account_id: account?.accountId,
      is_author: true,
    };
  }, [defaultData, defaultPostDate, defaultService]);

  const onCreateClick = () => {
    selectPostAsDraft(defaultPost);
    toggleModal('createPost', true);
  }

  const publishedPost = selectedPost?.post_status == 'publish';

  // View
  return (
    <StyledSchedulePostActions {...rest}>
      <div className="header">
        <NekoTypo h1>
          Actions{selectedPostIds.length >= 1 && <small> ({selectedPostIds.length} selected)</small>}
        </NekoTypo>
      </div>
      <div className="body">

        {!selectedPostId && !selectedPostIds.length && <>
          <NekoButton className="primary action-button publish" disabled={busy || hasNoServices} onClick={onCreateClick} icon="plus">
            Create New Social Post
          </NekoButton>
        </>}

        {selectedPostId && !publishedPost && <>
          {draftEnabled && <NekoButton className="primary publish"
            icon={isDraft ? "check-circle" : "edit"}
            style={{ gridColumn: '1 / -1' }}
            disabled={busy || isLockedSelectedPost || !isModerator || isRemovedService}
            onClick={onMarkAsReadyClick}>
              {isDraft && <span>Mark as Ready</span>}
              {!isDraft && <span>Mark as Draft</span>}
          </NekoButton>}

          <div style={{ display: 'flex', gap: '8px', gridColumn: '1 / -1' }}>
            <NekoButton className={`primary action-button duplicate ${isPublished && "is-published"}`}
              icon="duplicate" disabled={isLockedSelectedPost || busy} onClick={onDuplicateClick}
              style={{ flex: 1 }}>
              Duplicate {isPublished && "as Draft"}
            </NekoButton>
            <NekoButton className="danger icon-button delete" icon="trash"
              disabled={busy || isLockedSelectedPost || !canDelete} onClick={onDeleteClick}
              style={{ flex: 1 }}>
              Delete
            </NekoButton>
          </div>

          {!isPublished && !selectedPost?.error &&
            <NekoButton className="primary publish"
            icon="rocket-launch"
              style={{ gridColumn: '1 / -1' }}
              disabled={busy || isLockedSelectedPost || !isModerator || isRemovedService}
              onClick={onPublishNowClick}>
              Publish Now
            </NekoButton>
          }
        </>}

        {selectedPostId && publishedPost && <>
          {selectedPost?.posted_url && <NekoButton className="primary" icon="external-link"
            style={{ gridColumn: '1 / -1' }} onClick={() => window.open(selectedPost.posted_url, '_blank')}>
            View the Post
          </NekoButton>}
          <NekoButton className="secondary" icon="duplicate" style={{ gridColumn: '1 / -1' }}
            disabled={busy} onClick={onDuplicateClick}>
            Duplicate
          </NekoButton>
        </>}

        {selectedPostIds.length > 1 &&
          <>
          
            {!publishedPost && draftEnabled &&
              <NekoButton className="primary publish"
              icon={multiSelectPostsStatusPublished ? "edit" : "rocket-launch"}
                disabled={multiSelectCannotModify}
                  onClick={() => 
                    onMultiSelectStatusChange(multiSelectPostsStatusPublished ? 'future' : 'draft')
                  }>
                {!multiSelectPostsStatusPublished && <span>Mark as Ready</span>}
                {multiSelectPostsStatusPublished && <span>Mark as Draft</span>}
              </NekoButton>
            }

            {!publishedPost && <NekoButton className="primary" icon="calendar-month" style={{ gridColumn: '1 / -1' }}
              disabled={busy || !isModerator} onClick={() => reschedulePosts(selectedPostIds)}
              title="Move them, in order, into the next free posting slots of their accounts">
              Reschedule to Free Slots
            </NekoButton>}

            {!publishedPost && <div style={{ display: 'flex', gap: '8px', gridColumn: '1 / -1' }}>
              <NekoButton className="secondary" icon="arrow-left" style={{ flex: 1 }}
                onClick={() => onMoveUpClick()} disabled={moveUpDisabled}>
                1 Day Earlier
              </NekoButton>
              <NekoButton className="secondary" icon="arrow-right" style={{ flex: 1 }}
                onClick={() => onMoveDownClick()} disabled={moveDownDisabled}>
                1 Day Later
              </NekoButton>
            </div>}

            <NekoButton className="danger" icon="trash" style={{ gridColumn: '1 / -1' }}
              onClick={() => toggleModal("deletePosts", true)} disabled={deleteAllDisabled}>
              Delete {selectedPostIds.length} Posts
            </NekoButton>
          </>
        }
      </div>
    </StyledSchedulePostActions>
  );
};

export default SchedulePostActions;
```