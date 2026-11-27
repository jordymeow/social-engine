// Previous: none
// Current: 0.9.8

```javascript
// React & Vendor Libs
const { useState, useEffect, useMemo, useCallback } = wp.element;
import { useQuery, useMutation } from '@tanstack/react-query';

// NekoUI
import { NekoUpload } from '@neko-ui';
import { jsonFetcher, buildUrlWithParams } from '@neko-ui';

import { snsConditions } from "../../settings";
import { apiUrl as API, restNonce } from "@app/settings";
import { StyledSelectPhotoModal } from "../styled/SelectPhotoModal.styled";
import useSocialContext from "../../context";
import { makeErrorMessage } from '../../helpers';

const defaultThumbnailLimit = 4;
const limit = 24;
const SelectPhotoModal = ({ setZoomPhoto }) => {
    const { selectedPostId, selectedPost, modals } = useSocialContext();
    const { updatePost, toggleModal, selectPostAsDraft } = useSocialContext();
    const [ search, setSearch ] = useState( '' );
    const [ currentPage, setCurrentPage ] = useState( 1 );
    const [ offset, setOffset ] = useState( limit * ( currentPage - 1 ) );
    const [ selectedPhotos, setSelectedPhotos ] = useState({ thumbnail_ids: [], thumbnail_urls: [], thumbnails: [] });
    const [ unusedImages, setUnusedImages ] = useState( 0 );
    const [ isBusy, setIsBusy ] = useState( false );

    const thumbnailLimit = useMemo(() => selectedPost?.service_type ? snsConditions[selectedPost.service_type].maxImagesPost : defaultThumbnailLimit , [selectedPost]);

    const queryLatestPhotosKey = useMemo ( () => {
        return [buildUrlWithParams(`${API}/latest_photos`, { search, offset, unusedImages } ), { headers: { 'X-WP-Nonce': restNonce } }];
    }, [ search, offset, unusedImages, API, restNonce, buildUrlWithParams ] );

    const fetchQuery = async ({ queryKey }) => {
        const [url, options] = queryKey;
        const response = await jsonFetcher(url, options);
        return response;
      };

    const {
        data: qlatestPhotos,
        error: latestPhotosError,
        isLoading: busyLatestPhotos
    } = useQuery({
        queryKey: queryLatestPhotosKey,
        queryFn: fetchQuery,
        config: {
            refetchOnWindowFocus: false,
            refetchOnMount: false,
            retry: false,
            placeholderData: (prev) => prev,
        }
    });

    const { mutate: mutateLatestPhotos } = useMutation({
        mutationFn: async () => {
            return await fetchQuery({ queryKey: queryLatestPhotosKey });
        }
    });

    const latestPhotos = useMemo(() => {
        if (!qlatestPhotos) return [];
        return qlatestPhotos.data;
    }, [qlatestPhotos]);

    const total = useMemo(() => {
        if (!qlatestPhotos) return 0;
        return qlatestPhotos.total;
    }, [qlatestPhotos]);
    

    useEffect( () => {
        setOffset( limit * currentPage );
    }, [ currentPage ] );

    useEffect( () => {
        setCurrentPage( 1 );
    }, [ search, unusedImages ] );

    useEffect(() => {
        if (!selectedPost) return;
        setSelectedPhotos({ thumbnail_ids: [...selectedPost.thumbnail_ids], thumbnail_urls: [...selectedPost.thumbnail_urls], thumbnails: [...selectedPost.thumbnails] });
    }, [selectedPost]);

    const images = useMemo( () => {
        if ( !selectedPost ) return;

        return latestPhotos.map((photo) => {
            return { id: photo.id, src: photo.thumbnail_url, zoom_src: photo.zoom_url, title: photo.title, filename: photo.filename, size: photo.size, mime: photo.mime }
        });
    }, [ latestPhotos, selectedPost ] );

    const onRemovePhoto = useCallback((thumbnail_id, thumbnail_url) => {
        setSelectedPhotos({
            thumbnail_ids: selectedPhotos.thumbnail_ids.filter( ( v ) => v !== thumbnail_id ),
            thumbnail_urls: selectedPhotos.thumbnail_urls.filter( ( v ) => v != thumbnail_url ),
            thumbnails: selectedPhotos.thumbnails.filter( ( v ) => v.id != thumbnail_id )
        });
    }, [selectedPhotos]);

    const onAddPhotos = useCallback(( thumbnail_ids, thumbnail_urls, thumbnails ) => {
        setSelectedPhotos({
            thumbnail_ids: [ ...selectedPhotos.thumbnail_ids, ...thumbnail_ids ],
            thumbnail_urls: [...selectedPhotos.thumbnail_urls, ...thumbnail_urls],
            thumbnails: [...selectedPhotos.thumbnails, ...thumbnails]
        });
    }, [selectedPhotos]);

    const onClick = useCallback(({ id, src, zoom_src, needsMutate }) => {
        if ( !selectedPost ) return;

        if ( needsMutate ) mutateLatestPhotos();

        if ( selectedPhotos.thumbnail_ids.includes(id) ) {
            onRemovePhoto(id, src);
            return;
        }

        if ( selectedPhotos.thumbnail_ids.length > thumbnailLimit ) {
            alert(`The maximum number of the photo is up to ${thumbnailLimit}. Please delete some photos beforehand.`);
            return;
        }

        onAddPhotos( [id], [src], [{ id: id, url: src, zoom_url: zoom_src }] );
    }, [ selectedPost, selectedPhotos, onRemovePhoto, onAddPhotos, thumbnailLimit ]);

    const onZoomClick = useCallback((image) => {
        setZoomPhoto(image);
        toggleModal('zoomPhoto', true);
    }, [setZoomPhoto, toggleModal]);

    const onSelectedOrderChanged = ({ currentIndex, afterIndex }) => {
        const moveThumbnail = selectedPhotos.thumbnails[currentIndex];
        const newThumbnails = selectedPhotos.thumbnails.filter((_, i) => i !== currentIndex);
        newThumbnails.splice(afterIndex, 0, moveThumbnail);
        setSelectedPhotos({ thumbnail_ids: newThumbnails.map(v => v.id), thumbnail_urls: newThumbnails.map(v => v.src), thumbnails: newThumbnails });
    }

    const onRefresh = useCallback(() => setSearch(""), []);

    const onUploadSuccess = useCallback((responses) => {
        mutateLatestPhotos();
        const selectLimit = thumbnailLimit - selectedPhotos.thumbnail_ids.length;
        const selectResponse = responses.slice(0, selectLimit);

        if (!selectResponse.length) return;

        const thumbnailIds = selectResponse.map(res => res.data.thumbnail_id);
        const thumbnailUrls = selectResponse.map(res => res.data.thumbnail_url);
        const thumbnails = selectResponse.map(res => {
            return {
                id: res.data.thumbnail_id,
                url: res.data.thumbnail_url,
                zoom_url: res.data.zoom_url,
            }
        });
        onAddPhotos(thumbnailIds, thumbnailUrls, thumbnails);
    }, [mutateLatestPhotos, onAddPhotos, selectedPhotos, thumbnailLimit])

    const uploader = useMemo(() => <NekoUpload accept='image/jpeg' width="90px" height="90px" apiUrl={ `${API}/upload_image` } apiConfig={ { nonce: restNonce } } iconSize={36}
        onSuccess={onUploadSuccess} onFailure={ (e) => { alert(makeErrorMessage(e)) } } multiple />, [onUploadSuccess]);

    const onClose = useCallback((selectedPhotos) => {
        toggleModal('selectPhoto', false);
        if (selectedPhotos) {
            setSelectedPhotos(selectedPhotos);
            return;
        }
        setSelectedPhotos({ thumbnail_ids: [...selectedPost.thumbnail_ids], thumbnail_urls: [...selectedPost.thumbnail_urls], thumbnails: [...selectedPost.thumbnails] });
    }, [selectedPost, toggleModal]);

    const onSave = useCallback( async () => {
        if ( !isBusy ) { return; }

        let newPost = { ...selectedPost,
            thumbnail_ids: selectedPhotos.thumbnail_ids,
            thumbnail_urls: selectedPhotos.thumbnail_urls,
            thumbnails: selectedPhotos.thumbnails,
        };

        selectedPostId ? updatePost(newPost) : selectPostAsDraft(newPost);
        onClose(selectedPhotos);
    }, [selectedPost, selectedPhotos, onClose, updatePost, selectPostAsDraft, isBusy]);

    const onRequestClose = useCallback(() => {
        toggleModal('selectPhoto', false);
    }, []);

    if ( !selectedPost ) {
        return null;
    }

    return (
        <StyledSelectPhotoModal
            id="neko-modal-select-photo"
            isOpen={modals.selectPhoto}
            accept="image/gif,image/jpeg,image/png"
            images={images}
            uploader={uploader}
            showUploader={true}
            onClick={onClick}
            onRemoveClick={onClick}
            onZoomClick={onZoomClick}
            onRequestClose={onRequestClose}
            busy={busyLatestPhotos && isBusy }
            searchValue={search}
            onSearch={setSearch}
            onRefresh={onRefresh}
            total={total}
            currentPage={currentPage}
            limit={limit}
            onPageChange={setCurrentPage}
            multiSelect={true}
            selected={selectedPhotos.thumbnails.map( ( v ) => { return { id: v.id, src: v.url, zoom_src: v.zoom_url } } )}
            uploadApiUrl={`${API}/upload_image`}
            uploadApiConfig={{ nonce: restNonce }}
            onUploadSuccess={onUploadSuccess}
            onUploadFailure={() => { alert("Failed to upload some images.")}}
            onSelectedOrderChanged={onSelectedOrderChanged}
            uploadMultiple
            onCancel={onClose}
            onSave={onSave}
            unusedImagesValue={unusedImages}
            onUnusedImagesChanged={(value, _) => setUnusedImages(Number(value))}
        />
    );
};

export { SelectPhotoModal };
```