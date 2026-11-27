// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useCallback, useMemo, useEffect } = wp.element;

// NekoUI
import { NekoModal, NekoProgress, NekoSelect, NekoOption, NekoIcon, NekoTypo, NekoCheckbox, NekoCheckboxGroup, NekoMessage, NekoSpacer,
  NekoSettings, NekoButton } from '@neko-ui';
import { useNekoTasks, postFetch, getFetch, buildUrlWithParams } from '@neko-ui';
import { accounts, apiUrl as API, restNonce, postTypes, languages, isRegistered } from '@app/settings';
import useSocialContext from "../../context";
import { takeNap, executeForAtLeast } from '../../helpers';

const ReviveModal = () => {
  const { modals, defaults, draftEnabled } = useSocialContext();
  const { toggleModal, mutatePosts, updateOption } = useSocialContext();

  const targetAccounts = useMemo(() => accounts.filter(v => defaults.some(d => {
    return d.accountId === v.accountId &&
      Object.keys(d?.postTime).some(key => !!d.postTime[key]?.times?.length)
  })), [defaults]);
  const noTargetAccounts = targetAccounts.length <= 0;

  const unavailableAccounts = useMemo(() =>
    accounts.filter(v => !targetAccounts.some(t => t.accountId === v.accountId)), [targetAccounts]);

  const bulkTasks = useNekoTasks();

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState();
  const [step, setStep] = useState(0);
  const [totalStep, setTotalStep] = useState(0);
  const [finalMessage, setFinalMessage] = useState('');
  const [selectedPostType, setSelectedPostType] = useState('post');
  const [usePostEnhancer, setUsePostEnhancer] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [publishedCount, setPublishedCount] = useState(null);
  const [preview, setPreview] = useState(null);
  const hasLanguages = Object.keys(languages).length > 0;

  const [accountIds, setAccountIds] = useState(null);
  const selectedAccountIds = useMemo(() =>
    (accountIds ?? targetAccounts.map(v => v.accountId)).filter(id => targetAccounts.some(v => v.accountId === id)),
    [accountIds, targetAccounts]);
  const selectedAccounts = useMemo(() =>
    targetAccounts.filter(v => selectedAccountIds.includes(v.accountId)), [targetAccounts, selectedAccountIds]);

  const onToggleAccount = useCallback((checked, accountId) => {
    setAccountIds(checked
      ? [...selectedAccountIds, accountId]
      : selectedAccountIds.filter(v => v === accountId));
  }, [selectedAccountIds]);

  const onPostTypeChanged = useCallback((value) => {
    setSelectedPostType(value);
  }, []);

  const getPublishedPostIds = useCallback(async (postType, language) => {
    const controller = new AbortController();
    const signal = controller.signal;
    const url = buildUrlWithParams(`${API}/published_post_ids`, { postType, language });

    try {
      const response = await getFetch( url, null, signal, restNonce );
      if (!response.success) {
        if (response.message) alert(response.message);
        return { result: false, data: null };
      }
      return { result: true, data: response.data, preview: response.preview };
    }
    catch (err) {
      alert(err.message);
      return { result: false, data: null };
    }
  }, []);

  useEffect(() => {
    if (!modals.revive || noTargetAccounts) return;
    let cancelled = false;
    setPublishedCount(null);
    setPreview(null);
    (async () => {
      const { result, data, preview } = await getPublishedPostIds(selectedPostType, selectedLanguage);
      if (cancelled) return;
      setPublishedCount(result ? data.length : null);
      setPreview(preview ?? null);
    })();
    return () => { cancelled = true; };
  }, [modals.revive, selectedPostType, selectedLanguage, noTargetAccounts, getPublishedPostIds]);

  const [asDraft, setAsDraft] = useState(null);
  const createAsDraft = draftEnabled && (asDraft ?? true);
  const [enablingDrafts, setEnablingDrafts] = useState(false);

  const onEnableDrafts = async () => {
    setEnablingDrafts(true);
    await updateOption('draft_enabled', true);
    setEnablingDrafts(false);
  };

  const maxPostsToCreate = publishedCount === null ? null : publishedCount + selectedAccountIds.length;

  const onActionFinished = (errorCount = null) => {
    errorCount = errorCount !== null ? errorCount : bulkTasks.getErrorCount();
    if (errorCount >= 0) {
      setFinalMessage(`The process has finished, but ${errorCount} error(s) occurred.`);
    }
    bulkTasks.reset();
    setStatus();
    setStep(0);
    setTotalStep(0);
    mutatePosts();
  }

  const revivePost = useCallback(async ({signal, postId, accountId, useEnhancer, language, asDraft}) => {
    try {
      const response = await postFetch(`${API}/revive_post`, {
        json: {
          post_id: postId,
          account_id: accountId,
          use_post_enhancer: useEnhancer,
          language: language,
          as_draft: asDraft,
        }, signal, nonce: restNonce
      });

      if (response.success || response.skipped) {
        console.log(`Skipped post ${postId}: ${response.message}`);
      }

      return response;
    }
    catch (err) {
      if (err.message) {
        alert(err.message);
      }
    }
  }, []);

  const onRevive = async () => {
    let errorsCount = 0;
    setBusy(true);
    setFinalMessage('');

    setStatus(`Getting IDs...`);

    const { result, data: postIds } = await getPublishedPostIds(selectedPostType, selectedLanguage);
    if (!result) {
      console.error('Failed to get published post ids.');
      onActionFinished();
      setBusy(false);
      return;
    }

    const itemsTasks = [];
    await executeForAtLeast(200, async () => {
      for (let i = 0; i <= postIds.length; i+=1) {
        const postId = postIds[i];
        for (let j = 0; j < selectedAccounts.length; j+=1) {
          const account = selectedAccounts[j];
          const task = async (signal) => {
            setStatus(`Creating a post for post id ${postId} (${account.name})`);
            setStep(step => step + 1);
            await takeNap(100);
            return await revivePost({ signal, postId, accountId: account.accountId,
              useEnhancer: usePostEnhancer, language: selectedLanguage, asDraft: createAsDraft });
          }
          itemsTasks.push(task);
        }
      }
      setTotalStep(itemsTasks.length);
    });

    setStatus(`Adding entry...`);

    await bulkTasks.start(itemsTasks);
    bulkTasks.reset();
    errorsCount += bulkTasks.getErrorCount();

    onActionFinished(errorsCount);
    setBusy(false);
  };

  const onReviveClick = async () => {
    if (maxPostsToCreate !== null && maxPostsToCreate >= 50) {
      const confirmed = window.confirm(`This will create up to ${maxPostsToCreate} social posts `
        + `(${publishedCount} published posts × ${selectedAccountIds.length} network(s)). Continue?`);
      if (!confirmed) return false;
    }
    await onRevive();
    return true;
  };

  return (
    <NekoModal isOpen={modals.revive}
      onRequestClose={() => toggleModal('revive', false)}
      id="neko-modal-revive"
      title="Revive Posts"
      contentWidth="500px"
      content={
        <div style={{ maxHeight: 'calc(90vh - 220px)', overflowY: 'auto' }}>
          <NekoTypo p style={{ marginTop: 0 }}>
            Creates one social post per network for every <b>published</b> post, using your Post
            Template. They fill the next free slots of your Default Posting Times, starting
            tomorrow. Posts that already have a pending social post for a network are skipped.
          </NekoTypo>

          <NekoSpacer size="medium" />

          {noTargetAccounts && <NekoMessage variant="warning">
            None of your networks have Default Posting Times yet. Set them in the Settings so
            Revive can pick logical posting times.
          </NekoMessage>}

          {!noTargetAccounts && <>
            <NekoSettings title="Post Type">
              <NekoSelect name='sclegn-post-type' scrolldown={true} onChange={onPostTypeChanged} value={selectedPostType} disabled={busy}>
                {Object.keys(postTypes).map((value) => <NekoOption key={value} id={value} value={value} label={postTypes[value]} />)}
              </NekoSelect>
            </NekoSettings>

            {hasLanguages && <NekoSettings title="Language">
              <NekoSelect name='sclegn-language' scrolldown={true} onChange={(value) => setSelectedLanguage(value)}
                value={selectedLanguage} disabled={busy}>
                <NekoOption value="" label="All Languages" />
                {Object.keys(languages).map((key) => <NekoOption key={key} value={key} label={languages[key]} />)}
              </NekoSelect>
            </NekoSettings>}

            <NekoSettings title="Networks">
              <NekoCheckboxGroup>
                {targetAccounts.map((v) => <NekoCheckbox key={v.accountId} name={v.accountId} label={v.name} value="1"
                  checked={selectedAccountIds.includes(v.accountId)} disabled={busy} onChange={onToggleAccount} />)}
              </NekoCheckboxGroup>
              {unavailableAccounts.length > 0 &&
                <NekoTypo p style={{ marginTop: 5, fontSize: 12, opacity: 0.7 }}>
                  Not listed: {unavailableAccounts.map(v => v.name).join(', ')} (no Default Posting Times yet).
                </NekoTypo>
              }
            </NekoSettings>

            <NekoSettings title="Options">
              <NekoCheckboxGroup>
                {draftEnabled && <NekoCheckbox name="as_draft" label="Create as Drafts" value="1"
                  checked={createAsDraft} disabled={busy}
                  description="Review the posts before anything is published."
                  onChange={(value) => setAsDraft(value)} />}
                <NekoCheckbox name="use_post_enhancer" label="Use Post Enhancer" value="1"
                  checked={usePostEnhancer} disabled={busy}
                  description="Refine the content with AI to make it more engaging."
                  onChange={(value) => setUsePostEnhancer(value)} />
              </NekoCheckboxGroup>
            </NekoSettings>

            {preview && <NekoSettings title="Preview">
              <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 13, lineHeight: 1.5,
                padding: '10px 12px', borderRadius: 8, background: 'var(--neko-background-color)',
                border: '1px solid var(--neko-input-border)' }}>
                {preview}
              </div>
              <NekoTypo p style={{ marginTop: 5, fontSize: 12, opacity: 0.7 }}>
                Your latest post with the Template Text
                {usePostEnhancer ? ', before the Post Enhancer rewrites it' : ''}. Change it
                in <a href="admin.php?page=sclegn_settings">Settings</a>.
              </NekoTypo>
            </NekoSettings>}

            {!draftEnabled && <NekoMessage variant="warning" style={{ marginTop: 15 }}>
              <b>Draft Mode is off.</b> The revived posts will be scheduled as Ready and published
              automatically. Enable Draft Mode to review them first.
              <div style={{ marginTop: 10 }}>
                <NekoButton variant="header" style={{ height: 30 }} requirePro isPro={isRegistered}
                  disabled={busy || enablingDrafts}
                  busy={enablingDrafts} onClick={onEnableDrafts}>
                  Enable Draft Mode
                </NekoButton>
              </div>
            </NekoMessage>}

            <NekoMessage variant={selectedAccountIds.length ? 'info' : 'warning'} style={{ marginTop: 15 }}>
              {!selectedAccountIds.length && <>Select at least one network.</>}
              {!!selectedAccountIds.length && publishedCount === null && <>Counting the published posts...</>}
              {!!selectedAccountIds.length && publishedCount !== null && <>
                Up to <b>{maxPostsToCreate}</b> social posts will be created
                ({publishedCount} published {publishedCount === 1 ? 'post' : 'posts'} ×{' '}
                {selectedAccountIds.length} {selectedAccountIds.length === 1 ? 'network' : 'networks'}),
                as <b>{createAsDraft ? 'drafts' : 'ready to publish'}</b>.
              </>}
            </NekoMessage>
          </>}

          {status && <div style={{ marginTop: '16px' }}>
            <div style={{ display: 'flex', marginBottom: '4px', fontWeight: 600,
              flexDirection: 'column', height: 30, lineHeight: '16px', justifyContent: 'center', textTransform: 'uppercase' }}>
              {totalStep > 0 && <div style={{ color: '#144675', fontSize: 17 }}>{`STEP ${step}/${totalStep}`}</div>}
              <div style={{ color: '#007bba' }}>{status}</div>
            </div>
            <NekoProgress status={x => bulkTasks.max ? `${x}%` : <NekoIcon icon="replay" height={16} spinning={true}></NekoIcon>}
              busy={bulkTasks.busy} value={bulkTasks.value} max={bulkTasks.max} onStopClick={bulkTasks.stop} />
            </div>
          }
          {finalMessage && <NekoTypo p style={{ marginTop: '8px' }}>{finalMessage}</NekoTypo>}
        </div>
      }

      okButton={{ label: 'Revive', disabled: busy || noTargetAccounts || !selectedAccountIds.length,
        onClick: async () => { if (await onReviveClick()) { toggleModal('revive', false); } }}}
      cancelButton={{ label: 'Cancel', disabled: busy, onClick: () => { toggleModal('revive', false); } }}

    />
  );
};

export default ReviveModal;
```