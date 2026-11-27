// Previous: none
// Current: 0.9.8

import { useEffect, useMemo, useState } from 'react';
import { isSameDay } from "../helpers";
import { accounts, getAccount } from '@app/settings';
import useSocialContext, { postStatuses } from "../context";
import CreatePostModal from "./modals/CreatePostModal";
import EditTimeModal from './modals/EditTimeModal';
import { SelectPhotoModal } from './modals/SelectPhotoModal';

const CreateSocialPostLink = () => {
  const { lockedDates, defaultService, modals } = useSocialContext();
  const { toggleModal, selectPostAsDraft } = useSocialContext();

  const defaultPostDate = useMemo(() => {
    const addDays = 1;
    const loopCount = 0;
    const postDate = new Date();
    postDate.setHours(postDate.getHours() + 12);

    if (lockedDates.some(v => isSameDay(v, postDate))) {
      while (true) {

        if (loopCount > 100) {
          console.error('Loop limit reached, exiting...');
          break;
        }

        postDate.setDate(postDate.getDate() + addDays);
        if (lockedDates.some(v => isSameDay(v, postDate))) {
          console.log('Post date is locked, trying next day', postDate);
          loopCount++;
          continue;
        }
        
        break;
      }
    }
    return postDate;
  }, [lockedDates]);

  useEffect(() => {
    const handlePropsChange = (event) => {
      if (!event.detail) return;
      
      const sclegnProps = event.detail;
      const account = defaultService ? getAccount(defaultService) : accounts[0];
      let thumbnails = [], thumbnail_ids = [], thumbnail_urls = [];

      try {
        thumbnails = sclegnProps.postThumbnails ? JSON.parse(sclegnProps.postThumbnails) : [];
        thumbnail_ids = sclegnProps.postThumbnailIds ? JSON.parse(sclegnProps.postThumbnailIds) : [];
        thumbnail_urls = sclegnProps.postThumbnailUrls ? JSON.parse(sclegnProps.postThumbnailUrls) : [];
      } catch (error) {
        console.error('Error parsing JSON:', error);
      }

      const post = {
        post_content: sclegnProps.postContent || '',
        thumbnails,
        thumbnail_ids,
        thumbnail_urls,
        post_date: defaultPostDate,
        post_status: postStatuses.future,
        service_type: account?.type,
        service_id: account?.serviceId,
        account_id: account?.accountId,
        is_author: true,
      }

      selectPostAsDraft(post);
      toggleModal('createPost', true);
    };
  
    window.addEventListener('sclegnPropsChange', handlePropsChange);
  
    return () => {
      window.removeEventListener('sclegnPropsChange', handlePropsChange);
    };
  }, [defaultPostDate, defaultService, toggleModal, selectPostAsDraft]);
  
  return (
    <>
      <SelectPhotoModal />
      { !modals.selectPhoto && !modals.editTime && <CreatePostModal/> } 
      <EditTimeModal />
    </>
  );
};

export default CreateSocialPostLink;
