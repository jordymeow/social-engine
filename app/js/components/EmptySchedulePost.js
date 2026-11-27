// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useState } = wp.element;

// NekoUI
import { NekoTypo, NekoIcon, NekoButton, NekoBusyOverlay } from '@neko-ui';
import { getAccount } from '@app/settings';
import { snsColors } from './styled/Common.styled';

import useSocialContext from "../context";
import { formatTime } from "./../helpers";
import { StyledEmptySchedulePost } from './styled/EmptySchedulePost.styled';

const EmptySchedulePost = ({ accountId, postDate, postStatus, basePost, ...rest }) => {

  const { defaults, displaySettings: { mode } } = useSocialContext();
  const { addPost, selectPost } = useSocialContext();
  const account = getAccount(accountId);
  const defaultData = defaults?.find(v => v.accountId === accountId);
  const isEnabled = new Date(postDate) > new Date();
  const className = account?.type + ' ' + (!isEnabled ? 'disabled' : '');
  const [isBusy, setIsBusy] = useState(false);

  const onClick = async () => {
    selectPost(null);
    setIsBusy(true);
    await addPost({
      post_content: basePost?.post_content ?? defaultData?.postContent,
      thumbnail_ids: basePost?.thumbnail_ids ?? null,
      post_date: new Date(postDate),
      post_status: postStatus,
      service_type: account.type,
      service_id: account.serviceId,
      account_id: accountId
    });
    setIsBusy(false);
  }

  if (!account) return null;

  return (
    <StyledEmptySchedulePost className={`empty-schedule-post ${mode} ${className}`} {...rest}>
      <NekoBusyOverlay busy={isBusy}>
        <div className="header">
          <div className="group">
            <NekoIcon icon={account.type} width="20" height="20" />
            <NekoTypo p style={{ marginLeft: '9px' }}>{account.name}</NekoTypo>
          </div>
          <div className="group">
            <NekoIcon icon="timer-outline" width="20" height="20" style={{ marginLeft: '15px' }} />
            <NekoTypo p style={{ marginLeft: '9px', marginRight: '10px' }}>{formatTime(postDate)}</NekoTypo>
          </div>
        </div>
        <div className="calendar-header">
          <NekoIcon icon={account.type} color="white" width="20" height="20" />
        </div>
        {isEnabled && <>
          <div className="list-body">
            <NekoButton icon="plus" onClick={onClick} rounded color={snsColors[account.type]} width={30} />
          </div>
          <div className="calendar-body">
            <NekoButton icon="plus" onClick={onClick} rounded color={snsColors[account.type]} width={30} height={30} />
            <NekoTypo p>{account.name}</NekoTypo>
          </div>
          <div className="body">
            <NekoButton icon="plus" onClick={onClick} rounded color={snsColors[account.type]} width={40} height={40} />
          </div>
        </>}
      </NekoBusyOverlay>
    </StyledEmptySchedulePost>
  );
}

export { EmptySchedulePost };