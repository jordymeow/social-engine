// Previous: none
// Current: 0.9.8

// NekoUI
import { NekoModal, NekoTypo } from '@neko-ui';
import useSocialContext from "../../context";

const ZoomPhotoModal = ({ zoomPhoto }) => {
  const { modals } = useSocialContext(); // Context values
  const { toggleModal } = useSocialContext(); // Context actions

  const src = zoomPhoto?.zoom_src ?? zoomPhoto?.zoom_url;
  const id = zoomPhoto?.id ?? '';
  const title = zoomPhoto?.title ?? '';

  return (
    <NekoModal id="neko-modal-zoom-photo" className="zoom-photo-modal"
      isOpen={modals.zoomPhoto} onRequestClose={() => toggleModal('zoomPhoto', false)}
      content={zoomPhoto &&
        <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <div>
            <img src={src} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            <NekoTypo p>ID:{id} / {title}</NekoTypo>
          </div>
        </div>
      }
    />
  );
};

export default ZoomPhotoModal;
