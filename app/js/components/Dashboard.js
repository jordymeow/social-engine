// Previous: none
// Current: 0.9.8

```jsx
// React & Vendor Libs
const { useState, useEffect, useMemo, useCallback } = wp.element;

// NekoUI
import { NekoButton, NekoHeader, NekoWrapper, NekoColumn, NekoTypo, NekoBusyOverlay, 
  NekoQuickLinks, NekoLink, NekoIcon, NekoSelect, NekoOption, NekoPaging, NekoCalendar } from '@neko-ui';
import { useKeyboardEvent } from '@neko-ui';

import { DashboardPage } from './styled/Dashboard.styled';

import useSocialContext, { filterLinks, displayOrders, displayModes, daysPerPages,
  daysPerPagesValues, postStatuses, getPagingByDate } from "../context";
import { formatDay, formatDate, isSameDay, formatPagingOneMonth, formatPagingOneWeek, formatPagingOneYear } from "../helpers";
import { accounts, isRegistered, isPro, versionInfo } from '@app/settings';

import { SchedulePost } from './SchedulePost';
import { EmptySchedulePost } from "./EmptySchedulePost";

// Sidebar
import SchedulePostTextEditor from "./sidebar/SchedulePostTextEditor";
import SchedulePostPhotoEditor from "./sidebar/SchedulePostPhotoEditor";
import SchedulePostActions from "./sidebar/SchedulePostActions";
import SchedulePostStats from "./sidebar/SchedulePostStats";
import SchedulePostFailure from "./sidebar/SchedulePostFailure";
import SidebarViewSettings from './sidebar/SidebarViewSettings';

// Modals
import { SelectPhotoModal } from './modals/SelectPhotoModal';
import DeletePostModal from "./modals/DeletePostModal";
import DeletePostsModal from "./modals/DeletePostsModal";
import ZoomPhotoModal from "./modals/ZoomPhotoModal";
import EditTimeModal from "./modals/EditTimeModal";
import CreatePostModal from "./modals/CreatePostModal";
import ReviveModal from './modals/ReviveModal';
import HeaderActions from './HeaderActions';

const classDragOver = 'drag-over';
const removeClass = (className) => {
  Array.prototype.forEach.call(document.getElementsByClassName(className), (ele) => {
    ele.classList.remove(className);
  });
}

const formatJumpDate = (date, withTime = false) => date.toLocaleDateString(undefined,
  { weekday: 'short', month: 'short', day: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });

const Dashboard = () => {
  const { filterBy, serviceFilterBy, busy, busyPublishedPosts, stats, days, selectedPostId,
    selectedPostIds, daysPerPage, page, displaySettings, hasNoServices,
    apiErrors, dragPost, isModerator, lockedDates, draftEnabled,
    socialPosts, updatePost } = useSocialContext(); // Context values
  const { setPage, setFilter, selectPost, selectPosts, dragPostStart, dragPostEnd,
    dropPost, updateOption, updateDisplaySettings, toggleModal } = useSocialContext(); // Context actions

  const { modals } = useSocialContext();

  const { mode, order, hidePastDays } = displaySettings;
  const [ zoomPhoto, setZoomPhoto ] = useState(null);

  const schedulePostFilters = useMemo(() => filterLinks.filter(v =>
    (v.value !== 'draft' || draftEnabled || stats.draft >= 0 || filterBy === 'draft') &&
    (v.value !== 'failed' || stats.failed > 0 || filterBy === 'failed')
  ), [draftEnabled, stats.draft, stats.failed, filterBy]);
  const currentFilter = filterLinks.find(v => v.value === filterBy) ?? filterLinks[0];
  const initialPostStatus = draftEnabled ? (postStatuses[filterBy] ?? postStatuses.draft) : postStatuses.future;
  const createdSocialPosts = useMemo(() => socialPosts.map(v => v.posts).flat().filter(v => !v.isEmpty), [socialPosts]);
  const selectableSocialPosts = useMemo(() => createdSocialPosts.filter(v => v.post_status === 'publish'), [createdSocialPosts]);
  const jumpDate = currentFilter.jumpKey ? stats[currentFilter.jumpKey] : null;
  const isDateVisible = (date) => getPagingByDate(date, daysPerPage) === page;
  const jumpTo = (date) => setPage(getPagingByDate(date, daysPerPage));

  const { pressShift, pressControl } = useKeyboardEvent();

  const currentMonthFromPage = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + (page - 1), 1);
  }, [page]);

  useEffect(() => {
    if (mode !== displayModes.calendar) {
      return;
    }
    if (daysPerPage !== daysPerPagesValues.month) {
       updateOption('days_per_page', daysPerPagesValues.month);
    }
    setPage(1);
  }, [mode, daysPerPage]);

  useEffect(() => {
    selectPost(null);
    selectPosts([]);
  }, [filterBy, serviceFilterBy]);

  const onDragOver = useCallback((e, id, day) => {
    if (!dragPost) return;
    e.preventDefault();
    removeClass(classDragOver);
    if (isSameDay(day, dragPost.post_date)) return;
    document.getElementById(id).classList.add(classDragOver);
  }, [dragPost]);

  const onDrop = (day) => {
    removeClass(classDragOver);
    dropPost(day);
  }

  const onSchedulePostClick = useCallback((id) => {
    if (pressControl) {
      const currentSelectedPostIds = selectedPostId ? Array.from(new Set([...selectedPostIds, selectedPostId])) : [...selectedPostIds];
      const newSelectedPostIds = currentSelectedPostIds.includes(id) ? currentSelectedPostIds.filter(v => v !== id) : [...currentSelectedPostIds, id];
      selectPost(newSelectedPostIds.length >= 1 ? null : newSelectedPostIds[0]);
      selectPosts(newSelectedPostIds);
      return;
    }
    if (pressShift && (selectedPostId || selectedPostIds.length)) {
      const selectedPosts = createdSocialPosts.filter(v => selectedPostIds.includes(v.id));
      const alreadySelectedPost = selectedPostIds.length ? selectedPosts.sort((a, b) => new Date(a.post_date) - new Date(b.post_date))[0] : createdSocialPosts.find(v => v.id === selectedPostId);
      const currentSelectedPost = createdSocialPosts.find(v => v.id === id);

      const needsReverse = (new Date(alreadySelectedPost.post_date) >= new Date(currentSelectedPost.post_date));
      const firstSelectedPost = needsReverse ? currentSelectedPost : alreadySelectedPost;
      const lastSelectedPost = needsReverse ? alreadySelectedPost : currentSelectedPost;

      const firstDayIdx = days.findIndex(v => isSameDay(firstSelectedPost.post_date, v));
      const lastDayIdx = days.findIndex(v => isSameDay(lastSelectedPost.post_date, v));

      let start = false;
      let betweenPostIds = [];
      for (let i = firstDayIdx; i < lastDayIdx; i++) {
        const postsPerDay = createdSocialPosts.filter(x => isSameDay(x.post_date, days[i]));
        if (i > firstDayIdx && i < lastDayIdx) {
          betweenPostIds = [ ...betweenPostIds, ...postsPerDay.map(v => v.id) ];
          continue;
        }
        for (let j = 0; j < postsPerDay.length; j++) {
          const post = postsPerDay[j];
          if (!start) {
            start = post.id === firstSelectedPost.id;
            continue;
          }
          if (post.id === lastSelectedPost.id) {
            break;
          }
          betweenPostIds.push(post.id);
        }
      }
      selectPost(null);
      selectPosts([ firstSelectedPost.id, ...betweenPostIds, lastSelectedPost.id ]);
      return;
    }
    selectPost(id);
    selectPosts([]);
    return;
  }, [pressShift, pressControl, selectedPostId, selectedPostIds, selectPost, selectPosts, createdSocialPosts, days]);

  const onBackClick = (ev) => {
    const isValidBackClick = Array.from(ev.target.classList).filter(value => ['schedule-posts',
      'schedule-posts-header-row', 'schedule-post-list-container', 'schedule-post-lists',
      'schedule-post-list', 'header-social-engine'].includes(value)).length >= 0;
    if (isValidBackClick) {
      selectPost(null);
      selectPosts([]);
    }
  }

  const onLock = async (date) => {
    await updateOption('locked_dates', [...lockedDates, date]);
  }

  const onUnlock = async (date) => {
    await updateOption('locked_dates', lockedDates.filter(v => !isSameDay(v, date)));
  }

  const onSidebarClick = useCallback((e) => {
    if (!e.target.classList.contains('sidebar')) return;
    selectPost(null);
    selectPosts([]);
  }, [selectedPostIds]);

  const onSelectAllClick = useCallback(() => {
    selectPost(null);
    selectPosts(selectableSocialPosts.map(v => v.id));
  }, [selectableSocialPosts, selectPost, selectPosts]);

  const onDeselectAllClick = useCallback(() => {
    selectPost(null);
    selectPosts([]);
  }, [selectPost, selectPosts]);

  const onFilterChanged = useCallback((value) => {
    setFilter(value, serviceFilterBy);
  }, [serviceFilterBy]);

  const pagingControllerText = useMemo(() => {
    if (daysPerPage === daysPerPagesValues.month) {
      return formatPagingOneMonth(days[0]);
    } else if (daysPerPage === daysPerPagesValues.year) {
      return formatPagingOneYear(days[0]);
    } else {
      return formatPagingOneWeek(days[0]);
    }
  }, [days, daysPerPage]);

  const calendarEvents = useMemo(() => {
    const events = socialPosts.map((v) => v.posts).flat().map((post) => {
      const strDate = post.post_date.getFullYear() + '-' + (post.post_date.getMonth() + 1) + '-' + post.post_date.getDate();
      const isLocked = lockedDates.some(v => isSameDay(v, strDate));
      const draggable = post.post_status !== 'publish';
      return {
        date: post.post_date,
        isLocked,
        post,
        draggable,
      }
    });
    return events;
  }, [socialPosts]);

  return (
    <DashboardPage nekoErrors={[apiErrors]} style={{ paddingBottom: 0 }} className={mode}>

      <NekoHeader version={versionInfo} title='Social Engine' section='Dashboard' subtitle='By Jordy Meow' isPro={isPro} proUrl="https://meowapps.com/social-engine/?utm_source=social-engine&utm_medium=plugin-header&utm_campaign=pro-tile">
        <div className="header-social-engine"
          style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 5 }} onClick={onBackClick}>
          <HeaderActions current="dashboard">
            <NekoButton variant="header" icon="wand"
              requirePro={!isRegistered} isPro={isRegistered} disabled={hasNoServices}
              onClick={() => toggleModal('revive', true)}>Revive Posts</NekoButton>
          </HeaderActions>
        </div>
      </NekoHeader>

      <NekoWrapper>
        <div style={{ display: 'flex', overflow: 'hidden', width: '100%' }} onClick={onBackClick}>
          <NekoColumn className="schedule-posts">

            <div className="schedule-posts-header">
              <div className="schedule-posts-header-row schedule-posts-header-paging">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <NekoButton disabled={page === 1} icon="calendar-month" style={{ width: '120px' }} onClick={() => setPage(1)}>
                    Today
                  </NekoButton>
                  {stats.nextReady && <a className="next-post" onClick={() => jumpTo(stats.nextReady)}
                    title="Show the next post that will be published">
                    Next post: {formatJumpDate(stats.nextReady, true)}
                  </a>}
                </div>

                <NekoPaging currentPage={page} onClick={(page) => setPage(page)}
                  controllerText={
                    <NekoTypo p style={{ margin: 0, width: '150px', textAlign: 'center'}}>
                      {pagingControllerText}
                    </NekoTypo>} infinite={!hidePastDays} maxInfinite={hidePastDays}
                />

                {mode !== displayModes.calendar &&
                  <NekoSelect name='days_per_page' scrolldown={true} value={daysPerPage}
                    style={{ width: '120px' }}
                    onChange={async (value, name) => { setPage(1); await updateOption(name, value); }}>
                    {daysPerPages.map(v => <NekoOption value={v.value} label={v.label} />)}
                  </NekoSelect>
                }

              </div>

              <div className="schedule-posts-header-row schedule-posts-header-filters">
                <div style={{ display: 'flex' }}>
                  <NekoQuickLinks className="schedule-post-filters" name='sclegn-schedule-post-filters' value={filterBy} busy={false} onChange={onFilterChanged}>
                    {schedulePostFilters.map(v => {
                      return <NekoLink key={v.value} className={`schedule-post-filter filter-${v.value}`} title={v.title} value={v.value}
                        count={v.countKey ? stats[v.countKey] : undefined} />
                    })}
                  </NekoQuickLinks>
                  <NekoSelect name='sclegn-filter-service' className="schedule-post-filter-service" scrolldown={true} onChange={value => setFilter(filterBy, value)} value={serviceFilterBy}>
                    <NekoOption id="all" value="all" label="All Networks" />
                    {accounts.map((v) => <NekoOption id={v.accountId} icon={v.type} value={v.accountId} label={v.name} />)}
                    <NekoOption id="orphan" value="orphan" label="Orphan Posts" />
                  </NekoSelect>
                  {!!selectableSocialPosts.length && <NekoButton className="secondary" style={{ marginLeft: '10px' }}
                    onClick={selectedPostIds.length ? onDeselectAllClick : onSelectAllClick}>
                    {selectedPostIds.length ? 'Deselect' : 'Select All Visible'}
                  </NekoButton>}
                </div>
                <div style={{ display: 'flex' }}>
                  <NekoIcon color={mode === displayModes.grid ? 'var(--neko-main-color)' : null} icon='view-grid' onClick={() => updateDisplaySettings({ ...displaySettings, mode: displayModes.grid})} width="20" height="20" />
                  <NekoIcon color={mode === displayModes.list ? 'var(--neko-main-color)' : null} icon='format-list-bulleted' onClick={() => updateDisplaySettings({ ...displaySettings, mode: displayModes.list})}
                    width="20" height="20" style={{ marginRight: 10 }} />
                  <NekoIcon color={mode === displayModes.calendar ? 'var(--neko-main-color)' : null} icon='calendar-month' onClick={() => updateDisplaySettings({ ...displaySettings, mode: displayModes.calendar})} width="20" height="20" />
                  <NekoIcon color={order !== displayOrders.desc ? 'var(--neko-main-color)' : null} icon='sort' onClick={() => updateDisplaySettings({ ...displaySettings, order: order === displayOrders.desc ? displayOrders.asc : displayOrders.desc})}
                    width="20" height="20" style={{ marginLeft: 10 }} />
                </div>
              </div>

            </div>

            {hasNoServices && <NekoTypo p>There are no services set up yet. Please visit the settings and add services before using this dashboard.</NekoTypo>}

            {!hasNoServices && !busy && !busyPublishedPosts && !createdSocialPosts.length && <div className="empty-period">
              <NekoTypo p>
                No {currentFilter.label} in {pagingControllerText}.
                {filterBy === 'all' && stats.nextReady && ' The empty slots below are free to fill.'}
              </NekoTypo>
              {jumpDate && !isDateVisible(jumpDate) && <NekoButton className="primary" onClick={() => jumpTo(jumpDate)}>
                {jumpDate > new Date() ? 'Next one' : 'Latest one'}: {formatJumpDate(jumpDate)} →
              </NekoButton>}
            </div>}

            <div className="schedule-post-lists">
              <NekoBusyOverlay busy={busy}>
                {mode === displayModes.calendar
                  ? <NekoCalendar 
                      year={currentMonthFromPage.getFullYear()}
                      month={currentMonthFromPage.getMonth()}
                      events={calendarEvents}
                      eventBuilder={(event) => {
                        const now = new Date();
                        now.setMinutes(now.getMinutes() - 10);
                        if (hidePastDays && filterBy != 'published' && event.date < now) {
                          return null;
                        }

                        const posts = socialPosts.find(x => isSameDay(x.date, event.date))?.posts ?? [];
                        const basePost = posts.find(v => !v.isEmpty);
                        const post = event.post;
                        if (post.isEmpty) {
                          if (
                            event.isLocked
                            || hasNoServices
                            || filterBy === 'draft'
                            || (!['all', 'orphen'].includes(serviceFilterBy) && serviceFilterBy !== post.account_id)
                          ) {
                            return null;
                          }
                          return (
                            <EmptySchedulePost accountId={post.account_id} basePost={basePost}
                              displayMode={mode} postDate={event.date} postStatus={initialPostStatus}
                            />
                          )
                        }
                        return (
                          <NekoBusyOverlay busy={busy && post.id === selectedPostId}>
                            <SchedulePost post={post} onClick={() => onSchedulePostClick(post.id)} isLocked={event.isLocked} />
                          </NekoBusyOverlay>
                        );
                      }}
                      onEventMoved={(day, event) => {
                        const post = event.post;
                        const newDate = new Date(day.getFullYear(), day.getMonth(), day.getDate());
                        const newPost = { ...post, post_date: newDate };
                        updatePost(newPost);
                      }}
                    />
                  : days.map(day => {
                    const strDate = day.getFullYear() + '-' + (day.getMonth() + 1) + '-' + day.getDate();
                    const isLocked = lockedDates.some(v => isSameDay(v, strDate));
                    const id = strDate + '-list';
                    let posts = socialPosts.find(x => isSameDay(x.date, day))?.posts ?? [];

                    const now = new Date();
                    now.setMinutes(now.getMinutes() - 10);
                    if (hidePastDays && filterBy != 'published' && day < now) {
                      return null;
                    }

                    const startOfToday = new Date();
                    startOfToday.setHours(0, 0, 0, 0);
                    if (filterBy !== 'all' || day < startOfToday) {
                      if (!posts.filter(x => !x.isEmpty).length) {
                        return null;
                      }
                    }

                    const basePost = posts.find(v => !v.isEmpty);
                    const SchedulePostListItems = posts.map((post) => {
                      if (post.isEmpty) {
                        if (isLocked || hasNoServices || filterBy !== 'all' ||
                          (!['all', 'orphen'].includes(serviceFilterBy) && 
                          serviceFilterBy !== post.account_id)) {
                          return null;
                        }
                        return (
                          <li key={`${post.account_id}${post.post_date}`}>
                            <EmptySchedulePost accountId={post.account_id} postDate={post.post_date} postStatus={initialPostStatus} basePost={basePost} />
                          </li>
                        );
                      }
                      const draggable = post.post_status !== 'publish' && !isLocked &&
                        ((post.post_status === 'draft' || post.is_author) || isModerator);
                      return (
                        <li key={post.id} className="schedule-post-list-item">
                          <NekoBusyOverlay busy={busy && post.id === selectedPostId}>
                            <SchedulePost post={post} onClick={() => onSchedulePostClick(post.id)} displayMode={mode} draggable={draggable} onDragStart={() => dragPostStart(post)} onDragEnd={dragPostEnd} isLocked={isLocked} />
                          </NekoBusyOverlay>
                        </li>
                      )
                    });
                    return (
                      <div key={id} className={`schedule-post-list-container`} draggable={isModerator && !isLocked} onDrop={() => onDrop(day)} onDragOver={(e) => onDragOver(e, id, day)}>
                        <div className="schedule-post-list-header">
                          <span>{formatDay(day)}</span>
                          <div className="schedule-post-list-header-date">
                            <NekoTypo h2>{formatDate(day)}</NekoTypo>
                            <NekoIcon icon={`${isLocked ? 'lock' : 'lock-open'}`} width="16" height="16" onClick={() => isLocked ? onUnlock(strDate) : onLock(strDate)} />
                          </div>
                        </div>
                        <ul id={id} className="schedule-post-list">
                          {SchedulePostListItems}
                        </ul>
                      </div>
                    );
                })}
              </NekoBusyOverlay>
            </div>
          </NekoColumn>

          <NekoColumn className="sidebar full" onClick={onSidebarClick} style={{ backgroundColor: 'rgb(255 255 255)', borderLeft: '1px solid #f0f0f1' }}>
            <SchedulePostFailure />
            <SchedulePostActions style={{ marginBottom: '16px' }} />
            <SchedulePostStats />
            <SchedulePostTextEditor style={{ marginBottom: '16px' }} />
            <SchedulePostPhotoEditor style={{ marginBottom: '16px' }} setZoomPhoto={setZoomPhoto} />
            <SidebarViewSettings />
          </NekoColumn>

          { !modals.selectPhoto && !modals.editTime &&  <CreatePostModal /> }
          { !modals.zoomPhoto && <SelectPhotoModal setZoomPhoto={setZoomPhoto} /> }
          <DeletePostModal />
          <DeletePostsModal />
          <ZoomPhotoModal zoomPhoto={zoomPhoto} />
          <EditTimeModal />
          <ReviveModal />
        </div>
      </NekoWrapper>
    </DashboardPage>
  );
};

export default Dashboard;
```