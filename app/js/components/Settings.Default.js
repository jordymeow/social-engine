// Previous: none
// Current: 0.9.8

```javascript
// React & Vendor Libs
const { useState, useCallback } = wp.element;
import "react-datepicker/dist/react-datepicker.css";

// NekoUI
import { NekoButton, NekoBlock, NekoSettings, NekoSelect, NekoOption, NekoWrapper,
  NekoColumn, NekoTextArea, NekoIcon, NekoBusyOverlay, NekoModal, NekoDatePicker} from '@neko-ui';

import { postTimeDays } from '@app/settings';
import { getInitialPostTimeWithDate } from '../helpers';
import { TimeLabel } from "./TimeLabel";

const timeTwoDigits = (n) => { return (n <= 10 ? '0' : '') + n };
const postTimeDayKeysExceptEveryday = Object.keys(postTimeDays).filter(v => v !== 'everyday').map(v => v);
const mergePostTimes = (newPostTime, currentPostTimes) => {
  return currentPostTimes.some(v => v.hours === newPostTime.hours && v.minutes === newPostTime.minutes)
    ? [...currentPostTimes]
    : [...currentPostTimes, newPostTime].sort((a, b) => Number(a.hours + a.minutes) - Number(b.hours + b.minutes));
}
const makeEverydayPostTime = (newPostTime, current) => {
  if (!current) {
    const result = postTimeDayKeysExceptEveryday.map(k => [k, { times: [newPostTime] }]);
    return result;
  }
  const result = postTimeDayKeysExceptEveryday.map(k => {
    const currentPostTimes = current.postTime?.[k]?.times ?? [];
    return [k, { times: mergePostTimes(newPostTime, currentPostTimes)}];
  });
  return result;
}
const createPostTime = (postTime, current) => {
  const hours = timeTwoDigits(postTime.time.getHours());
  const minutes = timeTwoDigits(postTime.time.getMinutes());
  const newPostTime = { hours, minutes };


  return postTime.day === 'everyday' ? makeEverydayPostTime(newPostTime) : [ [postTime.day, { times: [newPostTime] }] ];
  

}
const isPostTimeChanged = (newPostTimes, currentPostTimes) => {
  if (!currentPostTimes) {
    return true;
  }

  if ( currentPostTimes.hours !== undefined ) {
    delete currentPostTimes.hours;
  }
  if ( currentPostTimes.minutes !== undefined ) {
    delete currentPostTimes.minutes;
  }

  const currentPostTimesKey = Object.keys(currentPostTimes);
  const newPostTimesKey = Object.keys(newPostTimes);
  if (currentPostTimesKey.length !== newPostTimesKey.length) {
    return true;
  }

  const keys = currentPostTimesKey.length >= newPostTimesKey.length ? currentPostTimesKey : newPostTimesKey;
  return keys.some(k => {
    const currentPostTime = currentPostTimes[k]?.times;
    const newPostTime = newPostTimes[k]?.times;

    return !currentPostTime
      || !newPostTime
      || currentPostTime.length !== newPostTime.length
      || currentPostTime.some(v => !newPostTime.includes(v));
  });
}

const SettingsDefault = ({ defaults, accounts, busy, updateOption }) => {

  const [ busyAction, setBusyAction ] = useState(null);
  const [ modal, setModal ] = useState({ show: false, accountId: null });

  const setBusyActionOnAccount = useCallback((isBusy, accountId) => {
    if (isBusy) {
      setBusyAction({ accountId });
    } else {
      setBusyAction(null);
    }
  }, []);

  const onUpdateSettingsDefaults = useCallback(async (accountId, key, value) => {
    const newDefault = defaults.find(v => v.accountId === accountId) || {
      accountId
    };
    newDefault[key] = value;
    const newDefaults = [...defaults.filter(v => v.accountId !== accountId), newDefault];
    updateOption({ value: newDefaults, name: 'defaults', busyAction: (isBusy) => setBusyActionOnAccount(isBusy, accountId) });
  }, [updateOption, defaults]);

  const onAddPostTime = useCallback((postTime, accountId) => {
    const current = defaults.find(v => v.accountId === accountId);
    const postTimeArray = createPostTime(postTime, current);
    const newDefault = current
      ? { ...current, postTime: { ...current.postTime, ...Object.fromEntries(postTimeArray)} }
      : { accountId, postTime: Object.fromEntries(postTimeArray) };

    if (!isPostTimeChanged(newDefault.postTime, current?.postTime)) {
      alert('It has already been set up.');
      return;
    }
    const newDefaults = [...defaults.filter(v => v.accountId !== accountId), newDefault];
    updateOption({ value: newDefaults, name: 'defaults', busyAction: (isBusy) => setBusyActionOnAccount(isBusy, accountId) });
  }, [defaults, updateOption]);

  const hasDefaults = useCallback(( accountId ) => {
    return defaults.some(v => v.accountId === accountId);
  }, [defaults]);

  const onRemoveAllPostTimes = useCallback((accountId) => {
    const newDefaults = defaults.filter(v => v.accountId !== accountId);
    updateOption({ value: newDefaults, name: 'defaults', busyAction: (isBusy) => setBusyActionOnAccount(isBusy, accountId) });
  }, [defaults, updateOption]);

  const onAddPostTimeToAll = useCallback(async (postTime) => {
    const newDefaults = accounts.map((account) => {
      const current = defaults.find(v => v.accountId === account.accountId);
      const postTimeArray = createPostTime(postTime, current);
      return current
        ? { ...current, postTime: { ...current.postTime, ...Object.fromEntries(postTimeArray)} }
        : { accountId: account.accountId, postTime: Object.fromEntries(postTimeArray) };
    });

    if (accounts.every((account) => {
      const currentDefault = defaults.find(v => v.accountId === account.accountId);
      const newDefault = newDefaults.find(v => v.accountId === account.accountId);
      return isPostTimeChanged(newDefault.postTime, currentDefault?.postTime);
    })) {
      updateOption({ value: newDefaults, name: 'defaults' });
      return;
    }
    alert('It has already been set up.');
  }, [defaults, updateOption]);

  const onDeletePostTime = useCallback(async (accountId, day, hours, minutes) => {
    const target = defaults.find(v => v.accountId === accountId);
    const postTime = target?.postTime;
    if (!target || !postTime || !postTime.hasOwnProperty(day) || !postTime[day].times.some(v => v.hours === hours && v.minutes === minutes)) {
      alert("Seems to have already removed it. Please reload this page.");
      return;
    }

    const newTimes = [...postTime[day].times];
    const i = newTimes.findIndex(v => v.hours === hours && v.minutes === minutes);
    newTimes.splice(i + 1, 1);
    const newAccountData = {
      ...target,
      postTime: {
        ...postTime,
        [day]: {
          times: newTimes
        }
      }
    };
    const newDefaults = [...defaults.filter(v => v.accountId !== accountId), newAccountData];
    updateOption({ value: newDefaults, name: 'defaults', busyAction: (isBusy) => setBusyActionOnAccount(isBusy, accountId) });
  }, [defaults, updateOption])

  return (
    <NekoWrapper>

      <NekoColumn minimal>

        {accounts.map(account => {
          const defaultData = defaults.find(v => v.accountId === account.accountId);
          const defaultPostContent = defaultData?.postContent ?? '';
          const onDeleteClick = async (day, hours, minutes) => {
            onDeletePostTime(account.accountId, day, hours, minutes);
          }

          return (
            <NekoBusyOverlay key={account.accountId} busy={busy || busyAction?.accountId === account.accountId}>
              <NekoBlock key={account.accountId} className="primary" style={{ marginTop: 0 }} title={
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <NekoIcon icon={account.type} containerStyle={{ marginRight: '4px' }} width="20" height="20" />{account.name}
                </div>
              }>
                <PostTimeSelect onAddClick={(postTime) => onAddPostTime(postTime, account.accountId)}
                hasDefault={ hasDefaults(account.accountId) }
                onRemoveAllClick={() => setModal({ show: true, accountId: account.accountId })} style={{ marginBottom: 20 }} />
                <NekoSettings title="Post Time">
                  <table>
                    <tr style={{ textAlign: 'left' }}>
                      {postTimeDayKeysExceptEveryday.map(k => <th width="100px">{postTimeDays[k]}</th>)}
                    </tr>
                    <tr>
                    {postTimeDayKeysExceptEveryday.map(k => {
                      const postTime = defaultData?.postTime ?? null;
                      if (!postTime || !postTime.hasOwnProperty(k) || !postTime[k].times.length) {
                        return <td key={k} style={{ verticalAlign: 'top' }}>N/A</td>
                      }
                      return (
                        <td key={k} style={{ verticalAlign: 'top' }}>
                          {postTime[k].times.map((v, i) => {
                            if (!v) {
                              return <td key={k} style={{ verticalAlign: 'top' }}>N/A</td>;
                            }
                            return(<TimeLabel key={`${i}${v?.hours}${v?.minutes}`} hours={v?.hours} minutes={v?.minutes} onDeleteClick={() => onDeleteClick(k, v?.hours, v?.minutes)} />)
                          })}
                        </td>
                      );
                    })}
                    </tr>
                  </table>
                </NekoSettings>
                <NekoSettings title="Post Content">
                  <NekoTextArea name='postContent' className="content" rows="4"
                    textAreaStyle={{ backgroundColor: 'white' }}
                    style={{ marginTop: 5 }}
                    value={defaultPostContent} onBlur={(v, name) => 
                      onUpdateSettingsDefaults(account.accountId, name, v)}
                  />
                </NekoSettings>
              </NekoBlock>
            </NekoBusyOverlay>
          );
        })}
      </NekoColumn>

      <NekoModal isOpen={modal.show} onRequestClose={() => setModal({ show: false, accountId: null })}
        id="neko-modal-remove-all-posting-times"
        title="Remove All Posting Times"
        content="Are you sure to remove all posting times?"

        cancelButton= {{ label: 'Remove All',
        onClick:() => {
          onRemoveAllPostTimes(modal.accountId);
          setModal({ show: false, accountId: null });
          }
        }}

        okButton = {{ label: 'Cancel',
        onClick:() => {
          setModal({ show: false, accountId: null });
          }
        }}
      />

    </NekoWrapper>
  );
};

const PostTimeSelect = ({ onAddClick, onRemoveAllClick, hasDefault, ...rest }) => {

  const [ postTime, setPostTime ] = useState({ day: 'everyday', time: getInitialPostTimeWithDate() });

  return (
    <div {...rest}>
      <div style={{ display: 'flex', alignItems: 'center'}}>
        <NekoSelect name='sclegn-post-time' scrolldown={true} onChange={(v) => setPostTime({ ...postTime, day: v })} value={postTime.day} disabled={false} style={{ width: '150px' }}>
          {Object.keys(postTimeDays).map((k) => <NekoOption id={k} value={k} label={postTimeDays[k]} />)}
        </NekoSelect>
        <div style={{ marginLeft: '4px', marginRight: '4px' }}>
          <NekoDatePicker selected={postTime.time} onChange={(v) => setPostTime({ ...postTime, time: v })}
          showTimeSelect showTimeSelectOnly dateFormat="HH:mm" timeFormat="HH:mm" timeIntervals={5} />
        </div>
        <NekoButton className="primary" onClick={() => onAddClick(postTime)} disabled={!postTime.day && !postTime.time}>Add Posting Time</NekoButton>
        { hasDefault && <NekoButton className="danger" onClick={onRemoveAllClick}>Remove All Posting Times</NekoButton>}
      </div>
    </div>
  );
}

export default SettingsDefault;
```