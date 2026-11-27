// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useMemo, useEffect } = wp.element;

// NekoUI
import {
  NekoPill, NekoButton, NekoTypo, NekoPage, NekoBlock, NekoHeader, NekoContainer, NekoSettings, NekoModal, NekoInput, NekoTextArea, NekoLog,
  NekoTabs, NekoTab, NekoWrapper, NekoColumn, NekoCheckboxGroup, NekoCheckbox, NekoSelect, NekoOption, NekoQuickLinks, NekoLink,
  NekoAccordion, NekoIcon, NekoBusyOverlay, NekoMessage
} from '@neko-ui';
import { postFetch, toHTML } from '@neko-ui';

import {
  twitterColor, instagramColor, facebookColor, linkedinColor, pinterestColor,
  mastodonColor
} from '../components/styled/Common.styled';

import { LicenseBlock } from '@common';
import { apiUrl, prefix, domain, isRegistered, isPro, versionInfo, restNonce, postTypes, postTags, languages, accounts, options as defaultOptions, restUrl, postTimeDays } from '@app/settings';
import { FactoryService } from './settings/FactoryService';
import PublicAPIEndpoints from './PublicAPIEndpoints';
import { getInitialPostTimeWithDate } from '../helpers';
import { TimeLabel } from "./TimeLabel";

import i18n from '@app/i18n';
import HeaderActions from '@app/components/HeaderActions';
import { refreshLogs, clearLogs } from '@app/requests/logRequests';

const Settings = () => {

  const [options, setOptions] = useState(defaultOptions);
  const [busyAction, setBusyAction] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [optionError, setOptionError] = useState('');
  const [settingsSection, setSettingsSection] = useState(() => {
    const saved = localStorage.getItem('sclegn_settings_section');
    return saved || 'interface';
  });
  const [serviceSubsection, setServiceSubsection] = useState(() => {
    if (isTwitterEnabled) return 'twitter';
    if (isFacebookEnabled) return 'facebook';
    if (isLinkedInEnabled) return 'linkedin';
    if (isPinterestInEnabled) return 'pinterest';
    if (isMastodonEnabled) return 'mastodon';
    return 'twitter';
  });
  const [curlModal, setCurlModal] = useState({ isOpen: false, command: '', title: '' });
  const [busyPostTime, setBusyPostTime] = useState(null);
  const [removeModal, setRemoveModal] = useState({ show: false, accountId: null });
  const [postTimes, setPostTimes] = useState({});
  const [testPostId, setTestPostId] = useState('');
  const [testResult, setTestResult] = useState('');
  const [testError, setTestError] = useState('');
  const [testingPost, setTestingPost] = useState(false);
  const [newHashtag, setNewHashtag] = useState('');

  console.log(postTags);

  const baseUrl = restUrl.replace('/wp-json', '');
  const hasAI = typeof mwai !== 'undefined';
  const busy = busyAction;
  const services = options?.services ?? [];
  const modules = options?.modules ?? [];
  const defaults = options?.defaults ?? [];
  const draftEnabled = options?.draft_enabled ?? false;
  const publicAPI = options?.public_api ?? false;
  const apiToken = options?.api_token ?? '';
  const aiSuggestions = options?.ai_suggestions ?? false;
  const postEnhancerEnabled = options?.post_enhancer_enabled ?? false;
  const mcpSupport = options?.mcp_support ?? false;
  const defaultService = options?.default_service;
  const logsEnabled = options?.logs_enabled ?? false;
  const introMessage = options?.intro_message ?? true;
  const hashtags = options?.hashtags ?? [];
  const autoSchedules = options?.auto_schedules ?? [];

  const isTwitterEnabled = modules?.includes('twitter');
  const isFacebookEnabled = modules?.includes('facebook');
  const isLinkedInEnabled = modules?.includes('linkedin');
  const isPinterestInEnabled = modules?.includes('pinterest');
  const isMastodonEnabled = modules?.includes('mastodon');


  const defaultTemplate = "✨ {title}\n{excerpt:25}\n🔗 Read more: {url}";

  const hasDefaults = options.defaults?.length >= 0;
  const immediateStatus = draftEnabled ? 'create as draft' : hasDefaults ? 'schedule' : 'publish';

  const autoScheduleTimings = [
    { label: 'Disabled', value: 0 },
    { label: `Immediately (will ${immediateStatus})`, value: 1 },
    { label: '3 days later', value: 259200 },
    { label: 'One month later', value: 2592000 },
  ];

  const generateAutoScheduleId = () => 'as_' + Math.random().toString(36).substring(2, 10);

  const addAutoSchedule = () => {
    const newCard = {
      id: generateAutoScheduleId(),
      name: `Auto Schedule ${autoSchedules.length + 1}`,
      timing: 1,
      services: [],
      post_types: ['post'],
      post_tags: [],
      language: '',
    };
    updateOption({ value: [...autoSchedules, newCard], name: 'auto_schedules' });
  };

  const updateAutoSchedule = (cardId, key, value) => {
    const newCards = autoSchedules.map(c => c.id === cardId ? { ...c, [key]: value } : c);
    updateOption({ value: newCards, name: 'auto_schedules' });
  };

  const removeAutoSchedule = (cardId) => {
    const newCards = autoSchedules.filter(c => c.id !== cardId);
    updateOption({ value: newCards, name: 'auto_schedules' });
  };

  const getAutoScheduleConflicts = (card) => {
    if (!card.timing) return [];
    return autoSchedules.filter(other => {
      if (other.id === card.id || !other.timing) return false;
      const sharedServices = (card.services || []).some(s => (other.services || []).includes(s));
      if (!sharedServices) return false;
      const sharedTypes = (card.post_types || []).every(t => (other.post_types || []).includes(t));
      if (!sharedTypes) return false;
      const langCompatible = !card.language || !other.language || card.language === other.language;
      if (!langCompatible) return false;
      const cardTags = card.post_tags || [];
      const otherTags = other.post_tags || [];
      const tagsCompatible = cardTags.length === 0 || otherTags.length === 0 || cardTags.some(t => otherTags.includes(t));
      return tagsCompatible;
    });
  };

  useEffect(() => {
    localStorage.setItem('sclegn_settings_section', settingsSection);
  }, [settingsSection]);

  const generate_random_token = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  const timeTwoDigits = (n) => { return (n <= 10 ? '0' : '') + n };
  const postTimeDayKeysExceptEveryday = Object.keys(postTimeDays).filter(v => v !== 'everyday');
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
    const keys = currentPostTimesKey.length > newPostTimesKey.length ? currentPostTimesKey : newPostTimesKey;
    return keys.some(k => {
      const currentPostTime = currentPostTimes[k]?.times;
      const newPostTime = newPostTimes[k]?.times;
      return !currentPostTime
        || !newPostTime
        || currentPostTime.length !== newPostTime.length
        || currentPostTime.some(v => !newPostTime.includes(v));
    });
  }

  const updateOption = async ({ value, name, busyAction, onSuccess, baseOptions = null }) => {
    setBusyAction(true);

    const newOptions = {
      ...(baseOptions ?? options),
      [name]: value
    };

    try {
      const result = await postFetch(`${apiUrl}/update_option`, {
        json: { options: newOptions },
        nonce: restNonce
      });

      if (!result.success) {
        setOptionError(result.message);
        return;
      }
      setOptions(result.options);
      if (onSuccess) {
        await onSuccess(result.options);
      }
    }
    catch (err) {
      alert(err.message);
    }
    finally {
      setBusyAction(false);
    }
  }

  const deleteAllDrafts = async () => {
    setBusyAction(true);
    try {
      const result = await postFetch(`${apiUrl}/delete_all_drafts`, { nonce: restNonce });
      if (!result.success) {
        setOptionError(result.message);
        return;
      }
      alert('🟢 All drafts have been deleted.');
      setOptionError('');
    }
    catch (err) {
      alert(err.message);
    }
    finally {
      setBusyAction(false);
    }
  }

  const deleteAllSocialPosts = async (statuses, label) => {
    if (!window.confirm(`Are you sure you want to delete ${label}? This cannot be undone. `
      + `Your WordPress posts are not affected, only the social posts.`)) {
      return;
    }
    setBusyAction(true);
    try {
      const result = await postFetch(`${apiUrl}/delete_all_social_posts`, {
        nonce: restNonce, json: { statuses }
      });
      if (!result.success) {
        alert('Error: ' + (result.message ?? 'Unknown error.'));
        return;
      }
      alert(`🟢 ${result.count ?? 0} social post(s) have been deleted.`);
    }
    catch (err) {
      alert(err.message);
    }
    finally {
      setBusyAction(false);
    }
  }

  const onUpdateSettingsDefaults = async (accountId, key, value) => {
    const newDefault = defaults.find(v => v.accountId === accountId) || {
      accountId
    };
    newDefault[key] = value;
    const newDefaults = [...defaults.filter(v => v.accountId !== accountId), newDefault];
    setBusyPostTime(accountId);
    await updateOption({ value: newDefaults, name: 'defaults' });
    setBusyPostTime(null);
  };

  const onAddPostTime = async (postTime, accountId) => {
    const hours = timeTwoDigits(postTime.time.getHours());
    const minutes = timeTwoDigits(postTime.time.getMinutes());

    setBusyPostTime(accountId);
    try {
      const result = await postFetch(`${apiUrl}/add_posting_time`, {
        json: {
          account_id: accountId,
          day: postTime.day,
          hours: hours,
          minutes: minutes
        },
        nonce: restNonce
      });

      if (!result.success) {
        alert(result.message || 'Failed to add posting time');
        return;
      }

      setOptions(result.options);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyPostTime(null);
    }
  };

  const onRemoveAllPostTimes = async (accountId) => {
    const newDefaults = defaults.filter(v => v.accountId !== accountId);
    setBusyPostTime(accountId);
    await updateOption({ value: newDefaults, name: 'defaults' });
    setBusyPostTime(null);
  };

  const onDeletePostTime = async (accountId, day, hours, minutes) => {
    const target = defaults.find(v => v.accountId === accountId);
    const postTime = target?.postTime;
    if (!target || !postTime || !postTime.hasOwnProperty(day) || !postTime[day].times.some(v => v.hours === hours && v.minutes === minutes)) {
      alert("Seems to have already removed it. Please reload this page.");
      return;
    }

    const newTimes = [...postTime[day].times];
    const i = newTimes.findIndex(v => v.hours === hours && v.minutes === minutes);
    newTimes.splice(i, 1);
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
    setBusyPostTime(accountId);
    await updateOption({ value: newDefaults, name: 'defaults' });
    setBusyPostTime(null);
  };

  const hasDefaultsForAccount = (accountId) => {
    return defaults.some(v => v.accountId === accountId);
  };

  const getPostTimeForAccount = (accountId) => {
    if (!postTimes[accountId]) {
      const initial = { day: 'everyday', time: getInitialPostTimeWithDate() };
      setPostTimes({ ...postTimes, [accountId]: initial });
      return initial;
    }
    return postTimes[accountId];
  };

  const updatePostTimeForAccount = (accountId, updates) => {
    setPostTimes({ ...postTimes, [accountId]: { ...postTimes[accountId], ...updates } });
  };

  const requestService = async (serviceId, action = 'test', params = {}) => {
    setBusyAction(true);
    let res = await postFetch(`${apiUrl}/request_service`, { json: { id: serviceId, action, params }, nonce: restNonce });
    setBusyAction(false);
    return res;
  }

  const addService = async (serviceType, serviceName = 'My Service') => {
    const newServices = [...services, { name: serviceName, type: serviceType }];
    updateOption({ value: newServices, name: 'services' });
  }

  const modifyService = async (serviceId, updatedAttributes) => {
    let service = services.find(x => x.id === serviceId);
    service = { ...service, ...updatedAttributes };
    const newServices = [...services.filter(x => x.id !== serviceId), service];
    await updateOption({ value: newServices, name: 'services' });
  }

  const removeService = async (serviceId) => {
    const service = services.find(x => x.id === serviceId);
    const onSuccess = async (options) => {
      const targetIds = [];
      if (service.type === 'facebook') {
        if (service?.accounts) {
          const ids = service?.accounts?.map(v => v.hasOwnProperty('instagram') ?
            [v.id, v.instagram.id] : [v.id]).flat();
          targetIds.push(...ids);
        }
      }
      else if (service.type === 'pinterest' && !!service.boards) {
        const ids = service.boards?.map(v => v.id);
        targetIds.push(...ids);
      }
      else {
        targetIds.push(service.id);
      }
      const newDefaults = defaults.filter(v => !targetIds.includes(v.accountId));
      if (defaults.length === newDefaults.length) {
        return;
      }
      await updateOption({ value: newDefaults, name: 'defaults', baseOptions: options });
    }
    const newServices = services.filter(x => x.id !== serviceId);
    await updateOption({ value: newServices, name: 'services', onSuccess: onSuccess });
  }

  const sortedServices = useMemo(() => services.sort((a, b) => {
    if (a.id < b.id) { return -1; }
    if (a.id > b.id) { return 1; }
    return 0;
  }), [services]);

  const onOmtimizeDefaultsData = () => {
    const accountIds = accounts.map(v => v.accountId);
    const newDefaults = defaults.filter(v => accountIds.includes(v.accountId));
    updateOption({ value: newDefaults, name: 'defaults' });
  }

  const onResetEverything = async () => {
    setBusyAction(true);
    try {
      const result = await postFetch(`${apiUrl}/reset_all_data`, { nonce: restNonce });
      if (result && result.success === false) {
        alert('Error while resetting: ' + (result.message ?? 'Unknown error.'));
        return;
      }
      alert('Everything has been reset. The page will now reload.');
      window.location.reload();
    }
    catch (err) {
      alert('Error while resetting: ' + err.message);
    }
    finally {
      setBusyAction(false);
    }
  }

  const onExportSettings = async () => {
    setBusyAction(true);
    try {
      const data = { options };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const today = new Date();
      const filename = `social-engine-${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}.json`;
      link.setAttribute('download', filename);
      link.click();
    }
    catch (err) {
      alert(err.message);
    }
    finally {
      setBusyAction(false);
    }
  };

  const onImportSettings = async () => {
    setBusyAction(true);
    try {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'application/json';
      fileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) {
          setBusyAction(false);
          return;
        }
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const data = JSON.parse(e.target.result);
            const { options: importedOptions } = data;
            if (importedOptions) {
              await updateOption({ value: importedOptions.services || [], name: 'services', baseOptions: importedOptions });
              alert('Settings imported successfully. The page will now reload.');
              window.location.reload();
            }
          }
          catch (err) {
            alert('Error importing settings: ' + err.message);
          }
          finally {
            setBusyAction(false);
          }
        };
        reader.readAsText(file);
      };
      fileInput.click();
    }
    catch (err) {
      alert(err.message);
      setBusyAction(false);
    }
  };

  const colorForAccountType = (type) => {
    switch (type) {
      case 'twitter': return twitterColor;
      case 'instagram': return instagramColor;
      case 'facebook': return facebookColor;
      case 'linkedin': return linkedinColor;
      case 'pinterest': return pinterestColor;
      case 'mastodon': return mastodonColor;
      default: return '#000000';
    }
  };


  const onQuickTest = async () => {
    setTestingPost(true);
    setTestResult('');
    setTestError('');
    try {
      const response = await postFetch(`${apiUrl}/quick_test`, {
        json: {
          post_id: testPostId
        },
        nonce: restNonce
      });

      if (!response.success) {
        setTestError(response.message || 'Failed to generate test post');
        return;
      }

      setTestResult(response.result);
    } catch (err) {
      setTestError(err.message || 'An error occurred during the test');
    } finally {
      setTestingPost(false);
    }
  };

  return (
    <NekoPage>

      <NekoHeader version={versionInfo} title='Social Engine' section='Settings' subtitle='By Jordy Meow'
        isPro={isPro} proUrl="https://meowapps.com/social-engine/?utm_source=social-engine&utm_medium=plugin-header&utm_campaign=pro-tile"
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <HeaderActions current="settings" />
        </div>
      </NekoHeader>

      <NekoWrapper>

        <NekoColumn fullWidth>
          {introMessage && (
            <NekoContainer>
              <NekoTypo p>With Social Engine, you will be able to schedule your posts on social media in advance, and have them posted automatically for you. First, you'll need to set up your Social Networks, then you can start planning everything using the Dashboard.</NekoTypo>
            </NekoContainer>
          )}

          <NekoTabs keepTabOnReload={true}>

            <NekoTab title='Settings'>
              <NekoWrapper>

                <NekoColumn minimal fullWidth>
                  <NekoQuickLinks inversed name="quicklinks"
                    value={settingsSection} onChange={setSettingsSection}>
                    <NekoLink title="Dashboard" value="interface" />
                    <NekoLink title="Scheduling" value="scheduling" />
                    <NekoLink title="Public API" value="public_api" />
                    <NekoLink title="Others" value="advanced" />
                  </NekoQuickLinks>
                </NekoColumn>
              </NekoWrapper>

              <NekoWrapper style={{ marginTop: 15 }}>

                <NekoColumn minimal fullWidth>

                  {settingsSection === 'scheduling' && <>
                    <NekoBlock busy={busy} className="primary" title="Auto Schedule" action={<NekoButton className="secondary" icon="plus" onClick={addAutoSchedule} disabled={busy}>Add Auto Schedule</NekoButton>}>
                      <NekoTypo p style={{ marginBottom: 20 }}>
                        Automatically create social posts when you publish new WordPress posts. Create one or more schedules, each targeting different services, post types, tags, or languages. Every schedule is processed independently when a post is published.
                      </NekoTypo>

                      {autoSchedules.length === 0 && (
                        <NekoTypo p style={{ color: '#666', fontStyle: 'italic' }}>
                          No auto schedules yet. Add one to start automatically creating social posts.
                        </NekoTypo>
                      )}

                      {autoSchedules.map((card) => {
                        const conflicts = getAutoScheduleConflicts(card);
                        return (
                          <NekoAccordion isCollapsed={true} key={card.id} title={
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <NekoIcon icon="calendar-month" width="20" height="20" />
                              {card.name || 'Auto Schedule'}
                              {!card.timing && <NekoPill className="danger" label="Disabled" />}
                              {conflicts.length > 0 && <NekoPill className="warning" label="Conflict" />}
                            </div>
                          }>
                            <NekoBusyOverlay busy={busy}>
                              {conflicts.length > 0 && (
                                <NekoMessage className="warning" style={{ marginBottom: 15 }}>
                                  This schedule overlaps with: <strong>{conflicts.map(c => c.name).join(', ')}</strong>. They share at least one account and matching filters, so publishing a post may create duplicate social posts. Change the services/filters or disable one of them to avoid duplicates.
                                </NekoMessage>
                              )}

                              <NekoSettings title="Name">
                                <NekoInput name="name" value={card.name}
                                  onBlur={(value) => updateAutoSchedule(card.id, 'name', value)}
                                />
                              </NekoSettings>

                              <NekoSettings title="Auto-Schedule Posts">
                                <NekoSelect name="timing" scrolldown={true}
                                  onChange={(value) => updateAutoSchedule(card.id, 'timing', value)}
                                  value={card.timing} style={{ marginTop: 0 }}>
                                  {autoScheduleTimings.map((v) => <NekoOption key={v.value} id={v.value} value={v.value} label={v.label} />)}
                                </NekoSelect>
                              </NekoSettings>

                              <NekoSettings title="Services">
                                <NekoSelect scrolldown multiple name="services"
                                  value={card.services}
                                  onChange={(value) => updateAutoSchedule(card.id, 'services', value)}
                                >
                                  {accounts.map((v) => <NekoOption key={v.accountId} id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
                                </NekoSelect>
                              </NekoSettings>

                              <NekoSettings title="Post Types">
                                <NekoSelect scrolldown multiple name="post_types"
                                  value={card.post_types}
                                  onChange={(value) => updateAutoSchedule(card.id, 'post_types', value)}
                                >
                                  {Object.keys(postTypes).filter(key => !['nav_menu_item'].includes(key) && postTypes[key] !== 'Navigation Menus').map((key) => (
                                    <NekoOption key={key} value={key} label={postTypes[key]} />
                                  ))}
                                </NekoSelect>
                              </NekoSettings>

                              <NekoSettings title="Tags">
                                <NekoSelect scrolldown multiple name="post_tags"
                                  value={card.post_tags}
                                  onChange={(value) => updateAutoSchedule(card.id, 'post_tags', value)}
                                  description="The tags will be used to filter posts within the selected post types. If empty, all the posts will be scheduled."
                                  disabled={Object.keys(postTags).length === 0}
                                >
                                  {Object.keys(postTags).map((key) => (
                                    <NekoOption key={key} value={key} label={postTags[key]} />
                                  ))}
                                </NekoSelect>
                              </NekoSettings>

                              <NekoSettings title="Language">
                                <NekoSelect scrolldown name="language"
                                  value={card.language}
                                  onChange={(value) => updateAutoSchedule(card.id, 'language', value)}
                                  description="Filter posts by language (requires Polylang or WPML). If empty, all languages will be scheduled."
                                  disabled={Object.keys(languages).length === 0}
                                >
                                  <NekoOption value="" label="All Languages" />
                                  {Object.keys(languages).map((key) => (
                                    <NekoOption key={key} value={key} label={languages[key]} />
                                  ))}
                                </NekoSelect>
                              </NekoSettings>

                              <div style={{ marginTop: 15 }}>
                                <NekoButton className="danger" icon="trash"
                                  onClick={() => removeAutoSchedule(card.id)} disabled={busy}>
                                  Remove Auto Schedule
                                </NekoButton>
                              </div>
                            </NekoBusyOverlay>
                          </NekoAccordion>
                        );
                      })}
                    </NekoBlock>

                    <NekoBlock busy={busy} className="primary" title="Posting Times">
                      <NekoTypo p style={{ marginBottom: '15px' }}>
                        Configure default posting times for each account. These times will be used when auto-scheduling posts.
                      </NekoTypo>

                      {accounts.map(account => {
                        const defaultData = defaults.find(v => v.accountId === account.accountId);
                        const defaultPostContent = defaultData?.postContent ?? '';
                        const postTime = getPostTimeForAccount(account.accountId);

                        return (
                          <NekoAccordion key={account.accountId} title={
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <NekoIcon icon={account.type} containerStyle={{ marginRight: '4px' }} width="20" height="20" />
                              {account.name}
                            </div>
                          }>
                            <NekoBusyOverlay busy={busy || busyPostTime === account.accountId}>
                              <div style={{ marginTop: 15, marginBottom: 20 }}>
                                <div style={{ display: 'flex', alignItems: 'center'}}>
                                  <NekoSelect name='sclegn-post-time' scrolldown={true}
                                    onChange={(v) => updatePostTimeForAccount(account.accountId, { day: v })}
                                    value={postTime.day} disabled={false} style={{ width: '150px' }}>
                                    {Object.keys(postTimeDays).map((k) => <NekoOption key={k} id={k} value={k} label={postTimeDays[k]} />)}
                                  </NekoSelect>
                                  <div style={{ marginLeft: '4px', marginRight: '4px' }}>
                                    <input
                                      type="time"
                                      value={postTime.time ? `${String(postTime.time.getHours()).padStart(2, '0')}:${String(postTime.time.getMinutes()).padStart(2, '0')}` : '10:00'}
                                      onChange={(e) => {
                                        const [hours, minutes] = e.target.value.split(':');
                                        const newDate = new Date();
                                        newDate.setHours(parseInt(hours));
                                        newDate.setMinutes(parseInt(minutes));
                                        updatePostTimeForAccount(account.accountId, { time: newDate });
                                      }}
                                      style={{
                                        padding: '8px 12px',
                                        border: '1px solid var(--neko-light-gray)',
                                        borderRadius: '4px',
                                        fontFamily: 'var(--neko-font-family)',
                                        fontSize: 'var(--neko-font-size)',
                                        outline: 'none',
                                        cursor: 'pointer',
                                        background: 'white'
                                      }}
                                    />
                                  </div>
                                  <NekoButton className="primary" onClick={() => onAddPostTime(postTime, account.accountId)}
                                    disabled={!postTime.day || !postTime.time}>Add Posting Time</NekoButton>
                                  {hasDefaultsForAccount(account.accountId) &&
                                    <NekoButton className="danger" onClick={() => setRemoveModal({ show: true, accountId: account.accountId })}>
                                      Remove All Posting Times
                                    </NekoButton>
                                  }
                                </div>
                              </div>

                              <NekoSettings title="Post Time">
                                <table>
                                  <tr style={{ textAlign: 'left' }}>
                                    {postTimeDayKeysExceptEveryday.map(k => <th key={k} width="100px">{postTimeDays[k]}</th>)}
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
                                            return(
                                              <TimeLabel
                                                key={`${i}${v?.hours}${v?.minutes}`}
                                                hours={v?.hours}
                                                minutes={v?.minutes}
                                                onDeleteClick={() => onDeletePostTime(account.accountId, k, v?.hours, v?.minutes)}
                                              />
                                            )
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
                                  value={defaultPostContent}
                                  onBlur={(v, name) => onUpdateSettingsDefaults(account.accountId, name, v)}
                                />
                              </NekoSettings>
                            </NekoBusyOverlay>
                          </NekoAccordion>
                        );
                      })}
                    </NekoBlock>
                  </>}

                  {settingsSection !== 'scheduling' && (
                    <NekoWrapper>

                      <NekoColumn minimal>

                        {settingsSection === 'interface' && <>
                        <NekoBlock busy={busy} className="primary" title="Social Networks">
                          {!accounts.length && (
                            <div>
                              <NekoTypo p style={{ marginBottom: '15px' }}>
                                You haven't connected any social media accounts yet. Get started by adding your first service in the <strong>Social Networks</strong> tab.
                              </NekoTypo>
                              <NekoTypo p>
                                Social Engine supports Twitter/X, Facebook, Instagram, LinkedIn, Pinterest, and Mastodon. Once connected, you'll be able to schedule posts to all your accounts from one place.
                              </NekoTypo>
                            </div>
                          )}
                          {accounts.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                              {accounts.map((account) => {
                                return (
                                  <div key={account.accountId} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '12px 15px',
                                    background: colorForAccountType(account.type),
                                    borderRadius: '10px',
                                    color: 'white'
                                  }}>
                                    <NekoIcon icon={account.type} containerStyle={{ marginRight: '10px' }} width="20" height="20" />
                                    <span style={{ flex: 1, fontWeight: 500 }}>{account.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </NekoBlock>

                        <NekoBlock busy={busy} className="primary" title="Social Posts">
                          {!accounts.length && <p>Start by creating your first service in the Social Networks tab.</p>}
                          {accounts.length > 0 &&
                            <>
                              <NekoTypo p style={{ marginBottom: '15px' }}>
                                Set up defaults to speed up your workflow when creating social posts. These settings will be pre-filled when you create new posts.
                              </NekoTypo>

                              <NekoSettings title="Default Service">
                                <NekoSelect name="default_service" scrolldown={true} onChange={(value, name) => updateOption({ value, name })} value={defaultService} style={{ marginTop: 0 }}>
                                  {accounts.map((v) => <NekoOption id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
                                </NekoSelect>
                              </NekoSettings>

                              <NekoSettings title="Template Text">
                                <NekoTextArea name="template" value={options?.template || defaultTemplate}
                                  onBlur={(value, name) => updateOption({ value, name })}
                                  description="Default text template for new posts. Available variables: {title}, {url}, {site}, {author}, {excerpt:25} (limit to 25 words), {content:50}, {tags}, {date}, {acf:fieldname}"
                                />
                              </NekoSettings>

                              <NekoSettings title="Embed Link">
                                <NekoCheckboxGroup max="1">
                                  <NekoCheckbox name="use_post_link" label="Enabled" value="1"
                                    checked={options?.use_post_link ?? false}
                                    description="For compatible services, this will embed the link in the post instead of just posting it in the text. This works only if a single link is detected in the post content."
                                    onChange={(value, name) => updateOption({ value, name })} />
                                </NekoCheckboxGroup>
                              </NekoSettings>

                              <NekoSettings title="Featured Image">
                                <NekoCheckboxGroup max="1">
                                  <NekoCheckbox name="use_featured_image" label="Enabled" value="1"
                                    checked={options?.use_featured_image ?? false}
                                    description="Automatically attach the post's featured image to social posts."
                                    onChange={(value, name) => updateOption({ value, name })} />
                                </NekoCheckboxGroup>
                              </NekoSettings>

                              <NekoSettings title="Draft Mode">
                                <NekoCheckboxGroup max="1">
                                  <NekoCheckbox name="draft_enabled" label="Enabled" value="1"
                                    checked={draftEnabled && isRegistered}
                                    description="Require manual approval before publishing. Useful when working with a team."
                                    requirePro={!isRegistered} isPro={isRegistered}
                                    onChange={(value, name) => updateOption({ value, name })} />
                                </NekoCheckboxGroup>
                              </NekoSettings>
                            </>
                          }
                        </NekoBlock>
                      </>}

                      {settingsSection === 'public_api' && <>
                        <NekoBlock busy={busy} className="primary" title="Public API">
                          <p style={{ marginBottom: 15 }}>
                            The Public API enables integration with automation platforms and external applications. Use it with <a href="https://www.make.com" target="_blank" rel="noopener noreferrer">Make.com ↗</a>, n8n, Zapier, or any platform that supports HTTP requests to automate social media workflows and connect your WordPress site with other services.
                          </p>
                          <NekoSettings title="Enable Public API">
                            <NekoCheckboxGroup max="1">
                              <NekoCheckbox name="public_api" label="Enabled" value="1"
                                checked={publicAPI}
                                description={toHTML(
                                  'This will allow you to use the <a href="https://meowarts.notion.site/Public-REST-API-198a2b85240347b38261bda351241ad7?pvs=4" target="_blank">Public API</a> to schedule posts from other websites or apps.'
                                )}
                                onChange={(value, name) => updateOption({ value, name })} />
                            </NekoCheckboxGroup>
                          </NekoSettings>

                          {publicAPI && (
                            <>
                              <NekoSettings title={"Bearer Token"}>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                  <NekoInput
                                    style={{ flex: 1 }}
                                    name='api_token'
                                    value={apiToken}
                                    onBlur={updateOption}
                                  />
                                  <NekoButton
                                    rounded
                                    icon="replay"
                                    onClick={() => updateOption({ value: generate_random_token(), name: 'api_token' })}
                                  />
                                </div>
                              </NekoSettings>
                            </>
                          )}
                        </NekoBlock>

                        {publicAPI && (
                          <NekoBlock busy={busy} title="Authentication" className="primary">
                            <p style={{ marginBottom: 10, fontSize: 13 }}>
                              All endpoints require Bearer Token authentication. Include this header in all requests:
                            </p>
                            <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, fontSize: 12, marginBottom: 15 }}>
Authorization: Bearer {apiToken || 'YOUR_TOKEN'}
                            </pre>

                            <div style={{ padding: 15, border: '1px solid #ddd', borderRadius: 8, background: '#f8f8f8' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span style={{ padding: '2px 8px', backgroundColor: '#4CAF50', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>GET</span>
                                  <code style={{ fontSize: 14 }}>/wp-json/social-engine/api/v1/account</code>
                                </div>
                                <NekoButton
                                  size="small"
                                  className="secondary"
                                  icon="zap"
                                  onClick={() => setCurlModal({
                                    isOpen: true,
                                    title: 'Get Default Account',
                                    command: `curl -X GET "${baseUrl}/wp-json/social-engine/api/v1/account" \\\n  -H "Authorization: Bearer ${apiToken || 'YOUR_TOKEN'}"`
                                  })}
                                  title="Show cURL command"
                                >
                                  cURL
                                </NekoButton>
                              </div>
                              <p style={{ margin: 0, color: '#666', fontSize: 13 }}>Test authentication and get the default social media account</p>
                            </div>
                          </NekoBlock>
                        )}
                      </>}

                      {settingsSection === 'advanced' && <>
                        <NekoBlock busy={busy} title="User Interface" className="primary">
                          <NekoSettings title="Intro Message">
                            <NekoCheckboxGroup max="1">
                              <NekoCheckbox name="intro_message" label="Enabled" value="1"
                                checked={introMessage}
                                description="Display the introduction message at the top of the Settings page."
                                onChange={(value, name) => updateOption({ value, name })} />
                            </NekoCheckboxGroup>
                          </NekoSettings>
                        </NekoBlock>

                        <NekoBlock busy={busy} title="Maintenance" className="primary">
                          <p style={{ marginBottom: '15px' }}>
                            It is important to keep regular backups of your settings. Use Export Settings to save your configuration.
                            Import Settings allows you to restore a previous configuration.
                          </p>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <NekoButton className="blue" onClick={onExportSettings} style={{ flex: 1 }} disabled={busy}>
                              Export Settings
                            </NekoButton>

                            <NekoButton className="danger" onClick={onImportSettings} style={{ flex: 1 }} disabled={busy}>
                              Import Settings
                            </NekoButton>
                          </div>

                          <p style={{ marginBottom: '15px' }}>
                            Clean up the queue in one click. Only the social posts are deleted, your WordPress posts
                            are never touched. <b>Pending</b> means everything that has not been published yet, so
                            both the Drafts and the Ready posts. Useful when you changed your template and want to
                            start over with Revive Posts.
                          </p>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <NekoButton className="danger" style={{ flex: 1 }} disabled={busy}
                              onClick={() => deleteAllSocialPosts(['draft'], 'all the draft social posts')}>
                              Delete All Drafts
                            </NekoButton>

                            <NekoButton className="danger" style={{ flex: 1 }} disabled={busy}
                              onClick={() => deleteAllSocialPosts(['future'], 'all the ready (scheduled) social posts')}>
                              Delete All Ready
                            </NekoButton>

                            <NekoButton className="danger" style={{ flex: 1 }} disabled={busy}
                              onClick={() => deleteAllSocialPosts(['draft', 'future'], 'all the pending social posts (drafts and ready)')}>
                              Delete All Pending
                            </NekoButton>
                          </div>

                          <p style={{ marginBottom: '15px' }}>
                            Reset Everything starts from scratch: it deletes <b>all your settings, all your connected
                            services and every social post</b>, including the ones already published. This cannot be
                            undone, so export your settings first.
                          </p>

                          <NekoButton className="danger" onClick={() => setShowModal(true)} style={{ width: '100%' }} disabled={busy}>
                            Reset Everything
                          </NekoButton>
                        </NekoBlock>
                      </>}

                    </NekoColumn>

                    <NekoColumn minimal>

                      {settingsSection === 'interface' && <>
                        <NekoBlock busy={busy} className="primary" title="AI Engine"
                          mwaiPill={true} mwaiEnabled={hasAI}
                        >
                          <NekoSettings title="Suggestions">
                            <NekoCheckboxGroup max="1">
                              <NekoCheckbox name="ai_suggestions" label="Enabled" value="1"
                                checked={aiSuggestions}
                                description="Suggest content and hashtags when creating social posts."
                                disabled={!hasAI}
                                onChange={(value, name) => updateOption({ value