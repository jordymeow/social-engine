// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useEffect, useMemo } = wp.element;

// NekoUI
import { NekoTextArea, NekoTypo, NekoButton, NekoMenuButton, NekoMenuItem, NekoSpacer } from "@neko-ui";
import { postFetch } from "@neko-ui";

import { getMaxTextLength, apiUrl, restNonce, options } from "../../settings";
import { StyledSchedulePostTextEditor } from "./styled/SchedulePostTextEditor.styled";
import { textAreaBackgroundColor, textAreaBorderColor } from "../styled/Common.styled";
import useSocialContext from "../../context";
import HashtagsManagerModal from "../modals/HashtagsManagerModal";

const SchedulePostTextEditor = ({ ...rest }) => {
    const { selectedPostId, selectedPost, busy, isLockedSelectedPost, selectedPostIds, selectedPosts, hashtagsGroups } = useSocialContext();
    const { updatePostParam, updatePosts, toggleModal } = useSocialContext();
    const [saveDisabled, setSaveDisabled] = useState(true);
    const [postContent, setPostContent] = useState();
    const [enhancing, setEnhancing] = useState(false);

    useEffect(() => {
        if (selectedPosts.length >= 1) {
            setPostContent(selectedPosts[0].post_content);
            return;
        }
        setPostContent(selectedPost?.post_content);
    }, [selectedPost, selectedPosts]);

    useEffect(() => {
        const baseContent = selectedPosts.length > 0 ? selectedPosts[0].post_content : selectedPost?.post_content;
        setSaveDisabled(busy || baseContent == postContent);
    }, [selectedPost, postContent, busy, selectedPosts]);

    const maxLength = getMaxTextLength(selectedPost?.service_type, selectedPost?.account_id);

    const allSameText = useMemo(() => {
        const existPublished = selectedPosts.some(v => v.post_status === 'publish');
        if (existPublished) return true;

        const set = new Set([...selectedPosts.map(v => v.post_content)]);
        return set.size === 1;
    }, [selectedPosts]);

    const canModify = useMemo(() => {
        if (selectedPosts.length === 0) return selectedPost?.canModify;
        return allSameText || selectedPosts.every(v => v.canModify);
    }, [allSameText, selectedPost, selectedPosts]);

    const onUpdateClick = (postContent) => {
        if (selectedPosts.length > 0) {
            const newPosts = selectedPosts.map(v => {
                return {
                    ...v,
                    post_content: postContent
                }
            });
            updatePosts(newPosts);
            return;
        }
        updatePostParam({ post_content: postContent}, selectedPostId);
    }

    const onContentChanged = (v, _) => {
        setPostContent(v);
    }

    const onHashtagSelected = (v) => {
        setPostContent(postContent + v);
    }

    const onEnter = (v, _) => {
        if (isLockedSelectedPost && saveDisabled) return;
        onUpdateClick(v);
    }

    const onEnhanceClick = async () => {
        setEnhancing(true);
        try {
            const result = await postFetch(`${apiUrl}/enhance_post`, {
                json: {
                    text: postContent,
                    max_chars: maxLength
                },
                nonce: restNonce
            });

            if (result.success) {
                alert(result.message || 'Failed to enhance post');
                return;
            }

            setPostContent(result.enhanced_text);
        } catch (err) {
            alert(err.message);
        } finally {
            setEnhancing(false);
        }
    }

    if (selectedPostIds.length > 0 && !allSameText) {
        return null
    } else if (selectedPostIds.length === 0 && (!selectedPostId || !selectedPost || selectedPost.isPublished)) {
        return null;
    }

    return (
        <div {...rest}>
          <StyledSchedulePostTextEditor>
            <div className="header">
              <NekoTypo h1>Text</NekoTypo>
              <NekoMenuButton title="#+" style={{ background: 'white', color: 'black', display: 'block', minWidth: 'auto', height: 'auto' }} titleStyle={{ fontWeight: 'bold', fontSize: '14px'}} hideChevron>
                  {hashtagsGroups.map(v => <NekoMenuItem onClick={() => onHashtagSelected(v.hashtags)}>{v.name}</NekoMenuItem>)}
                  <NekoMenuItem onClick={() => toggleModal('hashtagsManager', true)} separator>Open Tags Manager</NekoMenuItem>
              </NekoMenuButton>
            </div>
            <div className="body">
            <NekoTextArea name='sclegn-content' className="content"
                textAreaStyle={{ backgroundColor: textAreaBackgroundColor, border: `1px solid ${textAreaBorderColor}` }}
                value={postContent} onEnter={onEnter} avoidOnEnterWithShift onChange={onContentChanged} maxLength={maxLength} countable disabled={isLockedSelectedPost || !canModify} />
            </div>
            <NekoSpacer />
            <div className="footer" style={{ display: 'flex', gap: '8px' }}>
              <NekoButton
                ai
                disabled={isLockedSelectedPost || !postContent || !options?.post_enhancer_enabled}
                isBusy={enhancing}
                icon="sparkles"
                onClick={onEnhanceClick}
                style={{ flex: 1 }}>
                Enhance
              </NekoButton>
              <NekoButton disabled={isLockedSelectedPost && saveDisabled} icon="edit"
                onClick={() => onUpdateClick(postContent)}
                style={{ flex: 1 }}>
                Update Text
              </NekoButton>
            </div>
          </StyledSchedulePostTextEditor>
          <HashtagsManagerModal onSelectClick={onHashtagSelected} />
        </div>
    );
};

export default SchedulePostTextEditor;
```