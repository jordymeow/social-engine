// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useState, useEffect, useMemo } = wp.element;
import "react-datepicker/dist/react-datepicker.css";

// NekoUI
import { NekoModal, NekoDatePicker } from '@neko-ui';
import useSocialContext from "../../context";

const EditTimeModal = () => {
  const { modals, selectedPostId, selectedPost, lockedDates } = useSocialContext(); // Context values
  const { toggleModal, updatePost, selectPostAsDraft } = useSocialContext(); // Context actions

  const [ editPost, setEditPost ] = useState(null);
  const excludeDates = useMemo(() => lockedDates.map(v => new Date(v)), [lockedDates]);

  useEffect(() => setEditPost(selectedPost), [selectedPost]);

  if (!editPost) return null;

  return (
    <NekoModal isOpen={modals.editTime} onRequestClose={() => toggleModal('editTime', false)}
      className="neko-modal-edit-time"
      id="neko-modal-edit-time"
      title="Edit the Post Time"
      content={
        <NekoDatePicker inline selected={new Date(editPost.post_date)}
          onChange={(v) => setEditPost({ ...editPost, post_date: v })}
          dateFormat="yyyy/MM/dd HH:mm" minDate={new Date()}
          excludeDates={excludeDates}
          showTimeInput
        />
      }

      okButton= {{ label: 'Save',
      onClick:() => {
        toggleModal('editTime', false);
        selectedPostId ? updatePost(editPost) : selectPostAsDraft(editPost);
        }
      }}

      cancelButton= {{ label: 'Cancel',
      onClick:() => {
        toggleModal('editTime', false);
        //setEditPost(selectedPost);
        }
      }}
    />
  );
};

export default EditTimeModal;
