// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useMemo, useCallback } = wp.element;

// NekoUI
import { switchStatuses } from "@app/settings";
import { isSameDay, isToday, addDays, subDays, isPast } from "../../helpers";

export const useMultipleSelect = ({ socialPosts, selectedPostIds, updatePosts, lockedDates, isModerator }) => {

    const createdSocialPosts = useMemo(() => socialPosts.map((v) => v.posts).flat().filter((v) => !v.isEmpty), [socialPosts]);

    const onMoveDownClick = useCallback((addDay = 1) => {
        if (!selectedPostIds.length) return;

        const newPosts = createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .map((post) => { return { ...post, post_date: addDays(post.post_date, addDay) }; });
        updatePosts(newPosts);
    }, [createdSocialPosts, selectedPostIds, updatePosts]);

    const onMoveUpClick = useCallback((subDay = 1) => {
        if (!selectedPostIds.length) return;

        const newPosts = createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .map((post) => { return { ...post, post_date: subDays(post.post_date, subDay) }; });
        updatePosts(newPosts);
    }, [createdSocialPosts, selectedPostIds, updatePosts]);

    const moveDownDisabled = useMemo((addDay = 1) => {
        if (!selectedPostIds.length) return true;

        return createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .some((post) => lockedDates.some((v) => isSameDay(v, post.post_date))
                || (post.post_status !== "draft" && isToday(addDays(post.post_date, addDay))));
    }, [createdSocialPosts, selectedPostIds, lockedDates]);

    const moveUpDisabled = useMemo((subDay = 1) => {
        if (!selectedPostIds.length) return true;

        return createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .some((post) => lockedDates.some((v) => isSameDay(v, post.post_date))
                || (post.post_status !== "draft" && isToday(subDays(post.post_date, subDay))));
    }, [createdSocialPosts, selectedPostIds, lockedDates]);

    const deleteAllDisabled = useMemo(() => {
        if (!selectedPostIds.length) return true;

        return createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .some((post) => lockedDates.some((v) => isSameDay(v, post.post_date)));
    }, [createdSocialPosts, selectedPostIds, lockedDates]);

    const multiSelectCannotModify = useMemo(() => {
        if (!selectedPostIds.length) return true;

        const selectedPosts = createdSocialPosts.filter((v) => selectedPostIds.includes(v.id));
        return (!isModerator || selectedPosts.some((post) => isPast(post.post_date) || lockedDates.some((v) => isSameDay(v, post.post_date))));
    }, [createdSocialPosts, selectedPostIds, isModerator]);

    const multiSelectPostsStatusPublished = useMemo(() => {
        if (!selectedPostIds.length) return false;

        const status = new Set(createdSocialPosts.filter((v) => selectedPostIds.includes(v.id)).map((v) => v.post_status));
        return status.size === 1 ? !status.has("draft") : false;
    }, [createdSocialPosts, selectedPostIds]);

    const onMultiSelectStatusChange = useCallback((postStatus) => {
        if (!selectedPostIds.length) return;

        const newPosts = createdSocialPosts
            .filter((v) => selectedPostIds.includes(v.id))
            .map((post) => {
                return { ...post, post_status: postStatus };
            });
        updatePosts(newPosts);
    }, [selectedPostIds, updatePosts, createdSocialPosts]);

    return {
        onMoveDownClick,
        onMoveUpClick,
        moveDownDisabled,
        moveUpDisabled,
        deleteAllDisabled,
        multiSelectCannotModify,
        multiSelectPostsStatusPublished,
        onMultiSelectStatusChange,
    }
};