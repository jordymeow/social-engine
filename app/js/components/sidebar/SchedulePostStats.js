// Previous: none
// Current: 0.9.8

const { useState, useEffect } = wp.element;

// NekoUI
import { NekoButton, getFetch, buildUrlWithParams, NekoTypo } from "@neko-ui";
import { apiUrl, restNonce, isRegistered } from '@app/settings';

import { StyledSchedulePostStats } from "./styled/SchedulePostStats.styled";
import useSocialContext from "../../context";

const SchedulePostStats = ({ ...rest }) => {
  const { selectedPost, selectedPostId } = useSocialContext();
  const [busyAction, setBusyAction] = useState(false);
  const [stats, setStats] = useState({});

  const onGetStats = async (id) => {
    const controller = new AbortController();
    const signal = controller.signal;
    const url = buildUrlWithParams(`${apiUrl}/post_stats`, { postId: id });

    setBusyAction(true);
    try {
      const res = await getFetch(url, null, signal, restNonce);
      console.log(`Result for ID ${id}`, res);
      const newStats = res.success ? {...res.data} : { error: res.message };
      setStats(newStats);
    }
    catch (err) {
      alert(err.message);
    }
    finally {
      setBusyAction(false);
    }
  }

  useEffect(() => {
    if (!selectedPost || selectedPost.post_status !== 'publish') {
      return;
    }
    onGetStats(selectedPost.id);
  }, [selectedPost]);

  if (!selectedPostId || selectedPost?.post_status !== 'publish') {
    return null;
  }

  if (!isRegistered) {
    return (
      <StyledSchedulePostStats>
        <div className="header">
          <NekoTypo h1>Statistics</NekoTypo>
        </div>
        <div><i>Pro Version only.</i></div>
      </StyledSchedulePostStats>
    );
  }

  return (
    <StyledSchedulePostStats {...rest}>
      <div className="header">
        <NekoTypo h1>Statistics</NekoTypo>
        <NekoButton className="secondary" small icon="refresh" isBusy={busyAction}
          title="Refresh the statistics" aria-label="Refresh the statistics"
          onClick={() => onGetStats(selectedPostId)} />
      </div>
      <div>
        {selectedPost.service_type === 'twitter' && <div style={{ display: 'flex', gap: 16 }}>
          <NekoTypo span>Likes: {stats?.likes ?? "-"}</NekoTypo>
          <NekoTypo span>Reposts: {stats?.reposts ?? "-"}</NekoTypo>
          <NekoTypo span>Replies: {stats?.replies ?? "-"}</NekoTypo>
        </div>}
        {selectedPost.service_type === 'facebook' && <>
          <NekoTypo span>Likes: {stats?.likes ?? "-"}</NekoTypo>
        </>}
      </div>
      {stats.error !== undefined && <NekoTypo p className="stats-error">
        {stats.error || 'The network did not return the statistics.'}
      </NekoTypo>}
    </StyledSchedulePostStats>
  );
};

export default SchedulePostStats;
