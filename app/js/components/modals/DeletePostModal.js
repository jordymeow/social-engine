// Previous: none
// Current: 0.9.8

// NekoUI
import { NekoModal, NekoButton  } from '@neko-ui';
import useSocialContext from "../../context";

const DeletePostModal = () => {
  const { modals, selectedPostId } = useSocialContext(); // Context values
  const { toggleModal, deletePosts } = useSocialContext(); // Context actions

  const onDeleteClick= () => {
    toggleModal('deletePost', false);
    deletePosts(selectedPostId);
  };

  const onCancelClick = () => {
    toggleModal('deletePost', false);
  }

  return (
    <NekoModal isOpen={modals.deletePost} onRequestClose={() => toggleModal('deletePost', false)}
      id="neko-modal-delete-post"
      title="Delete the Social Post"
      content="Are you sure to delete the social post?"

      customButtons={
        <>
        <NekoButton onClick={onDeleteClick}  disabled={false} style={{ marginRight: '4px'}} className="danger">Delete</NekoButton>
        <NekoButton onClick={onCancelClick} disabled={false} style={{ marginRight: '4px' }}>Cancel</NekoButton>
        </>
      }
    />
  );
};

export default DeletePostModal;
