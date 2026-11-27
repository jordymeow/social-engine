// Previous: none
// Current: 0.9.8

// NekoUI
import { NekoModal, NekoButton } from '@neko-ui';
import useSocialContext from "../../context";

const DeletePostsModal = () => {
  const { modals, selectedPostIds } = useSocialContext(); // Context values
  const { toggleModal, deletePosts } = useSocialContext(); // Context actions

  const count = selectedPostIds.length;

  const onDeleteClick = () => {
    toggleModal('deletePosts', false);
    deletePosts(selectedPostIds);
  };

  const onCancelClick = () => {
    toggleModal('deletePosts', false);
  };

  return (
    <NekoModal isOpen={modals.deletePosts} onRequestClose={() => toggleModal('deletePosts', false)}
      id="neko-modal-delete-posts"
      title="Delete the selected Social Posts"
      content={`Are you sure you want to delete ${count} selected social post${count > 1 ? 's' : ''}? `
        + `Your WordPress posts are not affected.`}

      customButtons={
        <>
          <NekoButton onClick={onDeleteClick} style={{ marginRight: '4px' }} className="danger">Delete</NekoButton>
          <NekoButton onClick={onCancelClick} style={{ marginRight: '4px' }}>Cancel</NekoButton>
        </>
      }
    />
  );
};

export default DeletePostsModal;
