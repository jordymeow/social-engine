// Previous: none
// Current: 0.9.8

const { useState, useEffect } = wp.element;

// NekoUI
import { NekoButton, NekoTypo } from "@neko-ui";
import { accounts, options } from '@app/settings';

import { StyledSchedulePostFailure } from "./styled/SchedulePostFailure.styled";
import useSocialContext from "../../context";
import { describeFailure } from "../../helpers";

const SchedulePostFailure = ({ ...rest }) => {
  const { selectedPost, selectedPostId, busy, isModerator, isLockedSelectedPost } = useSocialContext();
  const { publishNow, reschedulePosts } = useSocialContext();
  const [retrying, setRetrying] = useState(false);
  const [stillFailing, setStillFailing] = useState(false);

  useEffect(() => { setStillFailing(false); }, [selectedPostId]);

  const error = selectedPost?.error;
  if (!selectedPostId || !error) {
    return null;
  }

  const failure = describeFailure(error, selectedPost.service_type);
  const accountExists = accounts.some(v => v.accountId === selectedPost.account_id);

  const onRetry = async () => {
    setRetrying(true);
    const result = await publishNow(selectedPostId, { quiet: true });
    setStillFailing(!!result);
    setRetrying(false);
  };

  const onFix = () => {
    if (failure.external) {
      window.open(failure.fixUrl, '_blank');
    }
    else {
      location.href = failure.fixUrl;
    }
  };

  const onOpenLogs = () => {
    try { localStorage.setItem('sclegn_settings_section', 'advanced'); } catch (e) { /* private mode */ }
    location.href = 'admin.php?page=sclegn_settings';
  };

  return (
    <StyledSchedulePostFailure {...rest}>
      <div className="failure-title">
        <NekoTypo h1>{failure.title}</NekoTypo>
      </div>
      <NekoTypo p className="failure-hint">{failure.hint}</NekoTypo>
      <div className="failure-details">{error}</div>
      {stillFailing && <NekoTypo p className="failure-retry">Retried just now, still failing.</NekoTypo>}
      <div className="failure-actions">
        <NekoButton className="danger" icon="replay" isBusy={retrying}
          disabled={busy || isLockedSelectedPost || !isModerator || !accountExists}
          onClick={onRetry}>
          Retry Now
        </NekoButton>
        <NekoButton className="secondary" icon="calendar-month"
          disabled={busy || isLockedSelectedPost || !isModerator || !accountExists}
          onClick={() => reschedulePosts([selectedPostId])}
          title="Move it to the next free posting slot of its account">
          Reschedule
        </NekoButton>
        {failure.fixUrl && <NekoButton className="secondary" icon={failure.external ? 'external-link' : 'tools'} onClick={onFix}>
          {failure.fixLabel}
        </NekoButton>}
      </div>
      {!!options?.logs_enabled && <a className="failure-logs" onClick={onOpenLogs}>Open the logs</a>}
    </StyledSchedulePostFailure>
  );
};

export default SchedulePostFailure;
