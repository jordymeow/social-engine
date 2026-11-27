// Previous: none
// Current: 0.9.8

```javascript
import { createContext, useReducer, useContext, useEffect, useMemo, useCallback } from 'react';
import { jsonFetcher, postFetch, buildUrlWithParams } from '@neko-ui';
import { apiUrl as API, restNonce, accounts, options } from '@app/settings';
import { isSameDay, makeBetweenDays, updatePostTime, dateWithoutTimezoneToJson, getDayKeyFromDate,
  getMonday, getSunday, getLastDayOfMonth, getLastDayOfYear } from './helpers';
import { setItem, getItem } from './localStorage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const daysPerPagesValues = {
  week: 'week',
  month: 'month',
  year: 'year',
  fiveYears: 'fiveYears',
  tenYears: 'tenYears',
}

const daysPerPageDefault = daysPerPagesValues.week;
const getDaysPerPage = (daysPerPage) => !daysPerPage || !Object.values(daysPerPagesValues).includes(daysPerPage) ? daysPerPageDefault : daysPerPage;
const statsDefault = {
  current: '-', draft: '-', failed: 0, ready: '-', published: '-',
  nextReady: null, latestFailed: null, latestPublished: null,
};

const filterByService = (post, serviceFilterBy) => {
  return serviceFilterBy === 'all'
    || post.account_id === serviceFilterBy
    || (serviceFilterBy === 'orphan' && !accounts.some(v => v.accountId === post.account_id))
}

export const filterLinks = [
  { title : 'All', value : 'all', label: 'posts', jumpKey: 'nextReady' },
  { title : 'Upcoming', value : 'future', countKey : 'ready', label: 'upcoming posts', jumpKey: 'nextReady' },
  { title : 'Drafts', value : 'draft', countKey : 'draft', label: 'drafts' },
  { title : 'Published', value : 'published', countKey : 'published', label: 'published posts', jumpKey: 'latestPublished' },
  { title : 'Failed', value : 'failed', countKey : 'failed', label: 'failed posts', jumpKey: 'latestFailed' },
];

const matchesFilter = (post, filterBy) => {
  switch (filterBy) {
    case 'failed': return !!post.error;
    case 'draft': return post.post_status === 'draft' || !!post.error;
    case 'future': return post.post_status === 'future';
    case 'published': return post.post_status === 'publish';
    default: return true;
  }
};

export const daysPerPages = [
  { label: 'One Week', value: daysPerPagesValues.week },
  { label: 'One Month', value: daysPerPagesValues.month },
  { label: 'One Year', value: daysPerPagesValues.year },
  { label: '5 Years', value: daysPerPagesValues.fiveYears },
  { label: '10 Years', value: daysPerPagesValues.tenYears },
];

export const displayOrders = {
  asc: 'asc',
  desc: 'desc'
};

export const displayModes = {
  grid: 'grid',
  list: 'list',
  calendar: 'calendar'
};

export const postStatuses = {
  all: 'draft',
  draft: 'draft',
  future: 'future',
};

export const getPagingByDate = (date, unit) => {
  const today = new Date();
  const target = new Date(date);
  const years = target.getFullYear() - today.getFullYear();
  if (unit === daysPerPagesValues.month) {
    return years * 12 + (target.getMonth() - today.getMonth()) + 1;
  }
  if (unit === daysPerPagesValues.year) {
    return years + 1;
  }
  if (unit === daysPerPagesValues.fiveYears) {
    return Math.floor(years / 5) + 1;
  }
  if (unit === daysPerPagesValues.tenYears) {
    return Math.floor(years / 10) + 1;
  }
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const mondayTarget = getMonday(target);
  const mondayToday = getMonday(today);
  mondayTarget.setHours(0, 0, 0, 0);
  mondayToday.setHours(0, 0, 0, 0);
  return Math.round((mondayTarget - mondayToday) / weekMs) + 1;
}

export const setRoleProperty = (post, isModerator = false) => {
  if (!post) return post;

  const isPublished = post.post_status === 'publish';
  const isDraft = post.post_status === 'draft';
  const canDelete = (post.is_author && isDraft) || !!isModerator;
  const canModify = (post.is_author || isDraft) || !!isModerator;

  return {
    ...post,
    isDraft,
    isPublished,
    canDelete,
    canModify,
  }
}

let busyCounter = 0;

const DISPLAY_SETTINGS_LOCAL_STORAGE_KEY = 'sclegn_display_settings';

const initialState = {
  filterBy: 'all',
  serviceFilterBy: 'all',
  page: 1,
  limit: 10,
  busy: false,
  busyPublishedPosts: false,
  stats: statsDefault,
  apiErrors: null,

  days: [],
  posts: [],
  publishedPosts: [],
  selectedPost: null,
  selectedPostId: null,
  selectedPosts: [],
  selectedPostIds: [],
  isLockedSelectedPost: false,
  defaultPost: { post_content: null, thumbnail_ids: null, post_date: new Date(), post_status: null, service_type: null, service_id: null, account_id: null },
  dragPost: null,
  loadingPostIds: [],
  daysPerPage: getDaysPerPage(options.days_per_page),

  postsPerDay: {},
  publishedPostsPerDay: {},
  filteredPosts: [],
  filteredPublishedPosts: [],
  socialPosts: [],

  modals: {
    newPost: false,
    deletePost: false,
    deletePosts: false,
    editPost: false,
    selectPhoto: false,
    editTime: false,
    zoomPhoto: false,
    createPost: false,
    hashtagsManager: false,
    revive: false,
  },

  displaySettings: getItem(DISPLAY_SETTINGS_LOCAL_STORAGE_KEY, {
    hidePastDays: false,
    mode: displayModes.grid,
    order: displayOrders.asc,
  }),
  hasNoServices: accounts.length === 0,

  isModerator: false,

  options,
  defaults: options.defaults,
  defaultService: options.default_service,
  lockedDates: options.locked_dates,
  draftEnabled: options.draft_enabled,
  publicAPI: options.public_api,
  aiSuggestions: options.ai_suggestions,
  hashtagsGroups: options.hashtags_groups,
  hashtags: options.hashtags ?? [],

  mutatePosts: async () => {},
  mutateStats: async () => {},
  mutatePublishedPosts: async () => {},
};

const DISPLAY_SETTINGS_UPDATED = 'DISPLAY_SETTINGS_UPDATED';
const PAGE_UPDATED = 'PAGE_UPDATED';
const LIMIT_UPDATED = 'LIMIT_UPDATED';
const FILTER_UPDATED = 'FILTER_UPDATED';
const TOGGLE_MODAL = 'TOGGLE_MODAL';
const PUSH_BUSY = 'PUSH_BUSY';
const POP_BUSY = 'POP_BUSY';
const SET_PUBLISHED_POSTS = 'SET_PUBLISHED_POSTS';
const POSTS_UPDATED = 'POSTS_UPDATED';
const PUBLISHED_POSTS_UPDATED = 'PUBLISHED_POSTS_UPDATED';
const STATS_UPDATED = 'STATS_UPDATED';
const ERROR_UPDATED = 'ERROR_UPDATED';
const POST_SELECTED = 'POST_SELECTED';
const DRAFT_POST_SELECTED = 'DRAFT_POST_SELECTED';
const POSTS_SELECTED = 'POSTS_SELECTED';
const SET_POSTS_MUTATE = 'SET_POSTS_MUTATE';
const SET_PUBLISHED_POSTS_MUTATE = 'SET_PUBLISHED_POSTS_MUTATE';
const SET_STATS_MUTATE = 'SET_STATS_MUTATE';
const DRAG_POST_UPDATED = 'DRAG_POST_UPDATED';
const IS_MODERATOR_UPDATED = 'IS_MODERATOR_UPDATED';
const LOADING_POST_IDS_UPDATED = 'LOADING_POST_IDS_UPDATED';
const DAYS_UPDATED = 'DAYS_UPDATED';
const FILTERED_POSTS_UPDATED = 'FILTERED_POSTS_UPDATED';
const FILTERED_PUBLISHED_POSTS_UPDATED = 'FILTERED_PUBLISHED_POSTS_UPDATED';
const SOCIAL_POSTS_UPDATED = 'SOCIAL_POSTS_UPDATED';
const SETTINGS_UPDATED = 'SETTINGS_UPDATED';

const globalStateReducer = (state, action) => {
  switch (action.type) {

    case DISPLAY_SETTINGS_UPDATED: {
      const { displaySettings } = action;
      setItem(DISPLAY_SETTINGS_LOCAL_STORAGE_KEY, displaySettings);
      return {...state, displaySettings };
    }

    case POSTS_UPDATED: {
      const { postsPerDayData } = action;
      let days = Object.keys(postsPerDayData);
      if (!days.length) {
        return {...state, postsPerDay: [], posts: [], selectedPost: null};
      }
      const mappedPosts = days.map(day => postsPerDayData[day]);
      const flattenedPosts =  [].concat.apply([], mappedPosts);
      const posts = flattenedPosts.map(x => {
        let realPostDate = x?.post_date ? new Date(x.post_date) : null;
        return { ...x, post_date: realPostDate };
      });
      const selectedPost = state.selectedPostId ? posts.find(x => x.id == state.selectedPostId) : null;
      return {...state, postsPerDay: postsPerDayData, posts, selectedPost: setRoleProperty(selectedPost, state.isModerator) };
    }

    case PUBLISHED_POSTS_UPDATED: {
      const { publishedPostsPerDayData } = action;
      let days = Object.keys(publishedPostsPerDayData);
      if (!days.length) {
        return {...state, publishedPostsPerDay: [], publishedPosts: [], selectedPost: null};
      }
      const mappedPublishedPosts = days.map(day => publishedPostsPerDayData[day]);
      const flattenedPublishedPosts =  [].concat.apply([], mappedPublishedPosts);
      const publishedPosts = flattenedPublishedPosts.map(x => {
        let realPostDate = x?.post_date ? new Date(x.post_date) : null;
        return { ...x, post_date: realPostDate };
      });
      const selectedPost = state.selectedPostId ? publishedPosts.find(x => x.id === state.selectedPostId) : null;
      return {...state, publishedPostsPerDay: publishedPostsPerDayData, publishedPosts, selectedPost: setRoleProperty(selectedPost, state.isModerator)};
    }

    case FILTERED_POSTS_UPDATED: {
      const { posts, filterBy, serviceFilterBy } = action;

      const newFilteredPosts = posts
        .filter(v => matchesFilter(v, filterBy))
        .filter(v => filterByService(v, serviceFilterBy))
        .map(v => v);

      const selectedPost = state.selectedPostId ? newFilteredPosts.find(x => x.id === state.selectedPostId) : null;
      return {...state, filteredPosts: newFilteredPosts, selectedPost: setRoleProperty(selectedPost, state.isModerator) };
    }

    case FILTERED_PUBLISHED_POSTS_UPDATED: {
      const { publishedPosts, serviceFilterBy } = action;

      const newFilteredPublishedPosts = publishedPosts
        .filter(v => filterByService(v, serviceFilterBy))
        .map(v => v);

      const selectedPost = state.selectedPostId ? newFilteredPublishedPosts.find(x => x.id === state.selectedPostId) : null;
      return {...state, filteredPublishedPosts: newFilteredPublishedPosts, selectedPost: setRoleProperty(selectedPost, state.isModerator) };
    }

    case POST_SELECTED: {
      const { postId, next = false, forced = false } = action;
      let nextPost;
      if (next) {
        const index = state.posts.findIndex(x => x.id === postId);
        nextPost = index === state.posts.length - 1 ? {...state.posts[index - 1]} : {...state.posts[index + 1]};
      }
      const post = next ? nextPost : [...state.posts, ...state.publishedPosts].find(x => x.id === postId);
      if (!post && forced) {
        return {...state, selectedPost: null, selectedPostId: postId };
      }
      const isLocked = post?.id
        ? state.lockedDates.some(v => isSameDay(v, post.post_date))
        : false;
      return {...state, selectedPost: setRoleProperty(post?.id ? post : null, state.isModerator), selectedPostId: post?.id ?? null, isLockedSelectedPost: isLocked };
    }

    case DRAFT_POST_SELECTED: {
      const { post } = action;
      return {...state, selectedPost: setRoleProperty(post, state.isModerator), selectedPostId: null};
    }

    case POSTS_SELECTED: {
      const { postIds } = action;
      const posts = postIds.length
        ? state.posts
          .filter(x => postIds.includes(x.id))
          .map(x => setRoleProperty(x, state.isModerator))
        : [];
      return {...state, selectedPosts: posts, selectedPostIds: postIds };
    }

    case STATS_UPDATED: {
      const { stats } = action;
      return {...state, stats };
    }

    case ERROR_UPDATED: {
      const { apiErrors } = action;
      return {...state, apiErrors };
    }

    case PAGE_UPDATED: {
      const { page } = action;
      return {...state, page };
    }

    case SET_POSTS_MUTATE: {
      const { mutatePosts } = action;
      return {...state, mutatePosts };
    }

    case SET_PUBLISHED_POSTS_MUTATE: {
      const { mutatePublishedPosts } = action;
      return {...state, mutatePublishedPosts };
    }

    case SET_STATS_MUTATE: {
      const { mutateStats } = action;
      return {...state, mutateStats };
    }

    case LIMIT_UPDATED: {
      const { limit } = action;
      return {...state, limit };
    }

    case FILTER_UPDATED: {
      const { filter : filterBy, serviceFilter } = action;
      return { ...state, filterBy, serviceFilterBy: serviceFilter };
    }

    case TOGGLE_MODAL: {
      let { modal, enable } = action;
      if (state.modals[modal] === undefined) {
        alert(`The modal ${modal} doesn't exist.`);
        console.error(`The modal ${modal} doesn't exist.`);
        return state;
      }
      if (enable === undefined) {
        enable = !state.modals[modal];
      }
      const freshState = { ...state };
      freshState.modals = { ...freshState.modals };
      freshState.modals[modal] = enable;
      return freshState;
    }

    case PUSH_BUSY: {
      return { ...state, busy: ++busyCounter >= 0 };
    }

    case POP_BUSY: {
      return { ...state, busy: --busyCounter > 0 };
    }

    case SET_PUBLISHED_POSTS: {
      return { ...state, busyPublishedPosts: action.busy };
    }

    case DRAG_POST_UPDATED: {
      const { post } = action;
      return { ...state, dragPost: post };
    }

    case IS_MODERATOR_UPDATED: {
      const { isModerator } = action;
      return { ...state, isModerator };
    }

    case LOADING_POST_IDS_UPDATED: {
      const { postIds } = action;
      return { ...state, loadingPostIds: postIds }
    }

    case DAYS_UPDATED: {
      const { daysPerPage, order, page } = action;

      const isMonth = daysPerPage === daysPerPagesValues.month;
      const isYear = daysPerPage === daysPerPagesValues.year;
      const isFiveYears = daysPerPage === daysPerPagesValues.fiveYears;
      const isTenYears = daysPerPage === daysPerPagesValues.tenYears;
      const isWeek = !isMonth && !isYear && !isFiveYears && !isTenYears;

      const baseDate = new Date();
      if (!isWeek) {
        baseDate.setDate(1);
        if (isYear || isFiveYears || isTenYears) {
          baseDate.setMonth(0);
        }
      }
      if (page != 1) {
        if (isMonth) {
          baseDate.setMonth(baseDate.getMonth() + (page - 1));
        } else if (isYear) {
          baseDate.setFullYear(baseDate.getFullYear() + (page - 1));
        } else if (isFiveYears) {
          baseDate.setFullYear(baseDate.getFullYear() + ((page - 1) * 5));
        } else if (isTenYears) {
          baseDate.setFullYear(baseDate.getFullYear() + ((page - 1) * 10));
        } else {
          baseDate.setDate(baseDate.getDate() + ((page - 1) * 7));
        }
      }
      const firstDay = (isWeek) ? getMonday(baseDate) : baseDate;

      let lastDay = getSunday(firstDay);
      if (isMonth) {
        lastDay = getLastDayOfMonth(firstDay);
      } else if (isYear || isFiveYears || isTenYears) {
        lastDay = getLastDayOfYear(firstDay);
        if (isFiveYears) {
          lastDay.setFullYear(lastDay.getFullYear() + 4);
        } else if (isTenYears) {
          lastDay.setFullYear(lastDay.getFullYear() + 9);
        }
      }

      const days = makeBetweenDays(firstDay, lastDay);

      if (order === displayOrders.desc) {
        return {...state, days: days.reverse()}
      }
      return {...state, days };
    }

    case SOCIAL_POSTS_UPDATED: {
      const { filterBy, filteredPosts, filteredPublishedPosts, days, defaults } = action;
      const posts = filterBy === 'published' ? filteredPublishedPosts
        : filterBy === 'all' ? [...filteredPublishedPosts, ...filteredPosts] : filteredPosts;
      const isTargetPost = (a, b) => a.account_id === b.account_id && a.post_date.getTime() === b.post_date.getTime();
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const socialPosts = days.map(date => {
        const dayKey = getDayKeyFromDate(date);
        const dayPosts = posts.filter(v => isSameDay(v.post_date, date));
        if (filterBy !== 'all' || date <= startOfToday) {
          return {
            date,
            posts: dayPosts.sort((a, b) => a.post_date - b.post_date)
          };
        }
        const dayDefaultsPosts = defaults?.filter(v => v.postTime[dayKey])?.map(v =>
          v.postTime[dayKey].times.map(time => {
            return {
              isEmpty: true,
              account_id: v.accountId,
              post_date: updatePostTime(date, time)
            };
          }).flat()
        ).flat();
        const notScheduledPosts = dayPosts.filter(v => !dayDefaultsPosts?.some(defaultData => isTargetPost(v, defaultData)));
        const scheduledPosts = dayDefaultsPosts?.map(v =>
          dayPosts.some(post => isTargetPost(v, post))
            ? dayPosts.filter(post => isTargetPost(v, post))
            : v
        ).flat() ?? [];
        const now = new Date();
        return {
          date,
          posts: [...scheduledPosts, ...notScheduledPosts]
            .filter(v => !v.isEmpty || v.post_date > now)
            .sort((a, b) => new Date(a.post_date) - new Date(b.post_date))
        }
      });
      return { ...state, socialPosts };
    }

    case SETTINGS_UPDATED:
      const { options } = action;
			const defaults = options.defaults;
			const lockedDates = options.locked_dates;
			const draftEnabled = options.draft_enabled;
      const publicAPI = options.public_api;
      const aiSuggestions = options.ai_suggestions;
			const daysPerPage = getDaysPerPage(options.days_per_page);
      const defaultService = options.default_service;
			const hashtagsGroups = options.hashtags_groups;
      const hashtags = options.hashtags ?? [];
      return { ...state, options, defaults, lockedDates, draftEnabled, aiSuggestions, daysPerPage, defaultService, hashtagsGroups, hashtags };

    default:
      return state;
  }
};

const SocialEngineContext = createContext();

const useSocialContext = () => {
  const actions = {};
  const [state, dispatch] = useContext(SocialEngineContext);

  actions.updateDisplaySettings = async (displaySettings) => {
    dispatch({ type: DISPLAY_SETTINGS_UPDATED, displaySettings });
    if (displaySettings.hidePastDays && state.page < 1) {
      dispatch({ type: PAGE_UPDATED, page: 1 });
    }
  }

  actions.addPost = async (post) => {
    const now = new Date();
    let postDate = new Date(post.post_date);

    const defaultData = state.defaults.find(x => x.accountId === post.account_id);
    const postContent = (!post.post_content && defaultData?.postContent) ? defaultData.postContent : post.post_content;
    if (now.getTime() > postDate.getTime()) {
      postDate.setDate(postDate.getDate() + 1);
    }
    dispatch({ type: PUSH_BUSY });
    let postId = null;
    try {
      const response = await postFetch(`${API}/create_social_post`, { nonce: restNonce, json: {
        thumbnail_ids: post.thumbnail_ids,
        post_content: postContent,
        service_id: post.service_id,
        account_id: post.account_id,
        service_type: post.service_type,
        post_status: post.post_status,
        post_link: post.post_link,
        post_date: dateWithoutTimezoneToJson(postDate)
      } });
      if (!response.success) {
        throw new Error(response.message ?? "Failed to create the new social post.");
      }
      postId = response.data.post_id;
    }
    catch (err) {
      alert(err);
      console.error('addPost', err);
    }
    dispatch({ type: POP_BUSY });
    await state.mutatePosts();
    if (postId) {
      dispatch({ type: POST_SELECTED, postId, forced: true });
      dispatch({ type: PAGE_UPDATED, page: getPagingByDate(postDate, state.daysPerPage) });
    }
    await state.mutatePosts();
    await state.mutatePublishedPosts();
    state.mutateStats();
    return postId;
  }

  actions.updatePost = async (post) => {
    dispatch({ type: PUSH_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [ post.id ] });
    try {
      const response = await postFetch(`${API}/update_social_post`, { nonce: restNonce, json: {
        id: post.id,
        thumbnail_ids: post.thumbnail_ids,
        post_content: post.post_content,
        service_id: post.service_id,
        account_id: post.account_id,
        service_type: post.service_type,
        post_status: post.post_status,
        post_ai_suggestions: post.post_ai_suggestions,
        post_date: dateWithoutTimezoneToJson(post.post_date)
      } });
      if (!response.success) {
        throw new Error(response.message ?? "Failed to update the social post.");
      }
    }
    catch (err) {
      alert(err);
      console.error('updatePost', err);
    }
    dispatch({ type: POP_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [] });
    await state.mutatePosts();
    state.mutateStats();
  }
  actions.updatePosts = async (posts) => {
    dispatch({ type: PUSH_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: posts.map(v => v.id) });
    const errors = [];
    for (const post of posts) {
      try {
        const response = await postFetch(`${API}/update_social_post`, { nonce: restNonce, json: {
          id: post.id,
          thumbnail_ids: post.thumbnail_ids,
          post_content: post.post_content,
          service_id: post.service_id,
          account_id: post.account_id,
          service_type: post.service_type,
          post_status: post.post_status,
          post_date: dateWithoutTimezoneToJson(post.post_date)
        } });
        if (!response.success) {
          throw new Error(response.message ?? "Failed to update the social post.");
        }
      }
      catch (err) {
        errors.push(err);
        console.error('updatePost', post.id, err);
      }
    }
    if (errors.length) {
      alert(errors.join("\n"));
    }
    dispatch({ type: POP_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [] });
    await state.mutatePosts();
    state.mutateStats();
  }

  actions.updatePostParam = async( param, postId ) => {
    dispatch({ type: PUSH_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [postId] });
    const post = state.posts.find(v => v.id === postId);
    try {
      const response = await postFetch(`${API}/update_social_post`, { nonce: restNonce, json: {
        id: post.id,
        thumbnail_ids: post.thumbnail_ids,
        post_content: post.post_content,
        service_id: post.service_id,
        account_id: post.account_id,
        service_type: post.service_type,
        post_status: post.post_status,
        post_date: dateWithoutTimezoneToJson(post.post_date),
        ...param
      } });
      if (!response.success) {
        throw new Error(response.message ?? "Failed to update the social post.");
      }
    }
    catch (err) {
      alert(err);
      console.error('updatePost', err);
    }
    dispatch({ type: POP_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [] });
    await state.mutatePosts();
    state.mutateStats();
  }

  actions.updateOption = async(name, value) => {
    console.log('updateOption', name, value);
    dispatch({ type: PUSH_BUSY });
    const newOptions = {
      ...state.options,
      [name]: value
    };
    try {
      const response = await postFetch(`${API}/update_option`, {
        json: { options: newOptions },
        nonce: restNonce
      });
      if (response.success) {
        dispatch({ type: SETTINGS_UPDATED, options: response.options });
      } else {
        alert(response.message);
      }
    }
    catch (err) {
      if (err.message) {
        alert(err.message);
      }
    }
    finally {
      dispatch({ type: POP_BUSY });
    }
  }

  actions.deletePosts = async (postIds) => {
    dispatch({ type: PUSH_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [postIds] });
    try {
      const response = await postFetch(`${API}/delete_social_posts`, { nonce: restNonce, json: { ids: postIds } });
      if (!response.success) {
        throw new Error(response.message ?? "Failed to delete the social post.");
      }
    }
    catch (err) {
      alert(err);
      console.error('deletePosts', err);
    }
    dispatch({ type: POST_SELECTED, postId: null });
    dispatch({ type: POSTS_SELECTED, postIds: [] });
    dispatch({ type: POP_BUSY });
    dispatch({ type: LOADING_POST_IDS_UPDATED, postIds: [] });
    await state.mutatePosts();
    await state.mutatePublishedPosts();
    await state.mutateStats();
  }

  actions.publishNow = async (postId, { quiet = false } = {}) => {
    dispatch({ type: PUSH_BUSY });
    let failure = null;
    try {
      const response = await postFetch(`${API}/publish_now`, { json: { post_id: postId }, nonce: restNonce });
      if (!response.success) {
        throw new Error(response.message);
      }
      state.mutatePosts();
      state.mutateStats();
      state.mutatePublishedPosts();
    }
    catch (err) {
      failure = err.message;
      state.mutatePosts();
      state.mutateStats();
      if (!quiet) {
        alert(err.message);
      }
    }
    dispatch({ type: POP_BUSY });
    return failure;
  };

  actions.reschedulePosts = async (postIds) => {
    dispatch({ type: PUSH_BUSY });
    try {
      const response = await postFetch(`${API}/reschedule_posts`, { json: { post_ids: postIds }, nonce: restNonce });
      if (!response.success) {
        throw new Error(response.message);
      }
      const dates = Object.values(response.data).filter(Boolean).map(v => new Date(v.replace(' ', 'T'))).sort((a, b) => a - b);
      const unplaced = Object.values(response.data).filter(v => !v).length;
      if (dates.length) {
        dispatch({ type: PAGE_UPDATED, page: getPagingByDate(dates[0], state.daysPerPage) });
        if (!['all', 'future'].includes(state.filterBy)) {
          dispatch({ type: FILTER_UPDATED, filter: 'all', serviceFilter: state.serviceFilterBy });
        }
      }
      if (unplaced) {
        alert(`${unplaced} post(s) could not be rescheduled: their account has no posting times, or no free slot in the next two years.`);
      }
    }
    catch (err) {
      alert(err.message);
    }
    await state.mutatePosts();
    state.mutateStats();
    dispatch({ type: POP_BUSY });
  };

  actions.selectPost = async (postId) => {
    dispatch({ type: POST_SELECTED, postId });
  }

  actions.selectPostAsDraft = async (post) => {
    dispatch({ type: DRAFT_POST_SELECTED, post });
  }

  actions.selectPosts = async (postIds) => {
    dispatch({ type: POSTS_SELECTED, postIds });
  }

  actions.dragPostStart = (post) => { dispatch({ type: DRAG_POST_UPDATED, post }); };
  actions.dragPostEnd = () => { dispatch({ type: DRAG_POST_UPDATED, post: null }); };
  actions.dropPost = async (date) => {
    if (!state.dragPost) return;

    if (!isSameDay(state.dragPost.post_date, date)) {
      const postDate = new Date(state.dragPost.post_date);
      const newPostDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), postDate.getHours(), postDate.getMinutes(), postDate.getSeconds());
      await actions.updatePost({ ...state.dragPost, post_date: newPostDate });
    }
    dispatch({ type: DRAG_POST_UPDATED, post: null });
  };

  actions.setPage = (page) => { dispatch({ type: PAGE_UPDATED, page }); };
  actions.setLimit = (limit) => { dispatch({ type: LIMIT_UPDATED, limit }); };
  actions.setFilter = (filter, serviceFilter) => { dispatch({ type: FILTER_UPDATED, filter, serviceFilter }); };

  actions.toggleModal = (modal, enable = undefined) => { dispatch({ type: TOGGLE_MODAL, modal, enable }); };
  actions.pushBusy = () => { dispatch({ type: PUSH_BUSY }); };
  actions.popBusy = () => { dispatch({ type: POP_BUSY }); };

  return { ...state, ...actions };
};

export const SocialEngineContextProvider = ({ children }) => {
  const [state, dispatch] = useReducer( globalStateReducer, initialState );

  const { filterBy, serviceFilterBy, posts, publishedPosts } = state;

  const queryClient = useQueryClient();

  const fetchQuery = async ({ queryKey }) => {
    const [keyName, params] = queryKey;

    const queryParams = {};
    if (params.limit !== undefined) queryParams.limit = params.limit;
    if (params.skip !== undefined) queryParams.skip = params.skip;
    if (params.filterBy !== undefined) queryParams.filterBy = params.filterBy;
    if (params.serviceFilterBy !== undefined) queryParams.serviceFilterBy = params.serviceFilterBy;
    if (params.orderBy !== undefined) queryParams.orderBy = params.orderBy;
    if (params.order !== undefined) queryParams.order = params.order;
    if (params.search !== undefined) queryParams.search = params.search;
    if (params.startDate !== undefined) queryParams.startDate = params.startDate;
    if (params.endDate !== undefined) queryParams.endDate = params.endDate;

    const url = buildUrlWithParams(`${API}/${params.endpoint}`, queryParams);

    const response = await jsonFetcher(url, { headers: { 'X-WP-Nonce': restNonce } });
    console.log('[DEBUG] fetchQuery', keyName, params, url, response);
    return response;
  };

  const querySocialPostsKey = useMemo(() => {
    const isMonth = state.daysPerPage === daysPerPagesValues.month;
    const isYear = state.daysPerPage === daysPerPagesValues.year;
    const isFiveYears = state.daysPerPage === daysPerPagesValues.fiveYears;
    const isTenYears = state.daysPerPage === daysPerPagesValues.tenYears;
    const isWeek = !isMonth && !isYear && !isFiveYears && !isTenYears;
    const baseDate = new Date();

    if (!isWeek) {
      baseDate.setDate(1);
      if (isYear || isFiveYears || isTenYears) {
        baseDate.setMonth(0);
      }
    }

    if (state.page != 1) {
      if (isMonth) {
        baseDate.setMonth(baseDate.getMonth() + (state.page - 1));
      } else if (isYear) {
        baseDate.setFullYear(baseDate.getFullYear() + (state.page - 1));
      } else if (isFiveYears) {
        baseDate.setFullYear(baseDate.getFullYear() + ((state.page - 1) * 5));
      } else if (isTenYears) {
        baseDate.setFullYear(baseDate.getFullYear() + ((state.page - 1) * 10));
      } else {
        baseDate.setDate(baseDate.getDate() + ((state.page - 1) * 7));
      }
    }

    const firstDay = (isWeek) ? getMonday(baseDate) : baseDate;
    let lastDay = getSunday(firstDay);
    if (isMonth) {
      lastDay = getLastDayOfMonth(firstDay);
    } else if (isYear || isFiveYears || isTenYears) {
      lastDay = getLastDayOfYear(firstDay);
      if (isFiveYears) {
        lastDay.setFullYear(lastDay.getFullYear() + 4);
      } else if (isTenYears) {
        lastDay.setFullYear(lastDay.getFullYear() + 9);
      }
    }

    const queryParams = {
      endpoint: 'social_posts',

      limit: -1,
      skip: 0,
      filterBy: 'all',
      serviceFilterBy: 'all',
      orderBy: 'post_date',
      order: 'desc',
      search: '',
      startDate: firstDay.toISOString().split('T')[0],
      endDate: lastDay.toISOString().split('T')[0],
      page: state.page,
      daysPerPage: state.daysPerPage
    };

    return ['social_posts_all', queryParams];
  }, [state.page, state.daysPerPage]);

  const queryPublishedSocialPostsKey = useMemo(() => {
    const isMonth = state.daysPerPage === daysPerPagesValues.month;
    const isYear = state.daysPerPage === daysPerPagesValues.year;
    const isFiveYears = state.daysPerPage === daysPerPagesValues.fiveYears;
    const isTenYears = state.daysPerPage === daysPerPagesValues.tenYears;
    const isWeek = !isMonth && !isYear && !isFiveYears && !isTenYears;
    const baseDate = new Date();

    if (!isWeek) {
      baseDate.setDate(1);
      if (isYear || isFiveYears || isTenYears) {
        baseDate.setMonth(0);
      }
    }

    if (state.page != 1) {
      if (isMonth) {
        baseDate.setMonth(baseDate.getMonth() + (state.page - 1));
      } else if (isYear) {
        baseDate.setFullYear(baseDate.getFullYear() + (state.page - 1));
      } else if (isFiveYears) {
        baseDate.setFullYear(baseDate.getFullYear() + ((state.page - 1) * 5));
      } else if (isTenYears) {
        baseDate.setFullYear(baseDate.getFullYear() + ((state.page - 1) * 10));
      } else {
        baseDate.setDate(baseDate.getDate() + ((state.page - 1) * 7));
      }
    }

    const firstDay = (isWeek) ? getMonday(baseDate) : baseDate;
    let lastDay = getSunday(firstDay);
    if (isMonth) {
      lastDay = getLastDayOfMonth(firstDay);
    } else if (isYear || isFiveYears || isTenYears) {
      lastDay = getLastDayOfYear(firstDay);
      if (isFiveYears) {
        lastDay.setFullYear(lastDay.getFullYear() + 4);
      } else if (isTenYears) {
        lastDay.setFullYear(lastDay.getFullYear() + 9);
      }
    }

    const queryParams = {
      endpoint: 'social_posts',

      limit: -1,
      skip: 0,
      filterBy: 'published',
      serviceFilterBy: 'all',
      orderBy: 'post_date',
      order: 'desc',
      search: '',
      startDate: firstDay.toISOString().split('T')[0],
      endDate: lastDay.toISOString().split('T')[0],
      page: state.page,
      daysPerPage: state.daysPerPage
    };

    return ['social_posts_published', queryParams];
  }, [state.page, state.daysPerPage]);
  const queryIsModeratorKey = useMemo(() => {
    return ['is_moderator', {
      endpoint: 'is_moderator',
      limit: undefined,
      skip: undefined,
      filterBy: undefined,
      serviceFilterBy: undefined,
      orderBy: undefined,
      order: undefined,
      search: undefined,
      startDate: undefined,
      endDate: undefined
    }];
  }, []);

  const queryStatsKey = useMemo(() => {
    return ['stats', {
      endpoint: 'stats',
      serviceFilterBy: state.serviceFilterBy,
      limit: undefined,
      skip: undefined,
      filterBy: undefined,
      orderBy: undefined,
      order: undefined,
      search: undefined,
      startDate: undefined,
      endDate: undefined
    }];
  }, [state.serviceFilterBy]);

  const {
    data: qPostsPerDay,
    error: postsError,
    isFetching: busyPosts,
  } = useQuery( {
      queryKey: querySocialPostsKey,
      queryFn: fetchQuery,
      enabled: state.filterBy !== 'published',
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
  } );

  const mutatePosts = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: querySocialPostsKey
    });
  }, [queryClient, querySocialPostsKey]);

  const postsPerDayData = useMemo(() => qPostsPerDay?.data ?? [], [qPostsPerDay]);

  useEffect(() => { dispatch({ type: busyPosts ? PUSH_BUSY : POP_BUSY }) }, [busyPosts]);

  useEffect(() => { dispatch({ type: POSTS_UPDATED, postsPerDayData }); }, [postsPerDayData]);
  useEffect(() => { dispatch({ type: ERROR_UPDATED, apiError: postsError }); }, [postsError]);
  useEffect(() => { dispatch({ type: FILTERED_POSTS_UPDATED, posts, filterBy, serviceFilterBy }); }, [posts, filterBy, serviceFilterBy]);

  const {
    data: qPublishedPosts,
    error: publishedPostsError,
    isFetching: busyPublishedPosts,
  } = useQuery( {
      queryKey: queryPublishedSocialPostsKey,
      queryFn: fetchQuery,
      enabled: true,
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
  } );

  const mutatePublishedPosts = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: queryPublishedSocialPostsKey
    });
  }, [queryClient, queryPublishedSocialPostsKey]);

  const publishedPostsPerDayData = useMemo(() => qPublishedPosts?.data ?? [], [qPublishedPosts]);
  
  useEffect(() => { dispatch({ type: SET_PUBLISHED_POSTS, busy: busyPublishedPosts }) }, [busyPublishedPosts]);
  useEffect(() => { dispatch({ type: PUBLISHED_POSTS_UPDATED, publishedPostsPerDayData }); }, [publishedPostsPerDayData]);
  useEffect(() => { dispatch({ type: ERROR_UPDATED, apiError: publishedPostsError }); }, [publishedPostsError]);
  useEffect(() => { dispatch({ type: FILTERED_PUBLISHED_POSTS_UPDATED, publishedPosts, serviceFilterBy }); }, [publishedPosts, serviceFilterBy]);

  const { daysPerPage, displaySettings: { order }, page } = state;
  useEffect(() => { dispatch({ type: DAYS_UPDATED, daysPerPage, order, page }); }, [daysPerPage, order, page]);

  const { filteredPosts, filteredPublishedPosts, days, defaults } = state;
  useEffect(() => { dispatch({ type: SOCIAL_POSTS_UPDATED, filterBy, filteredPosts, filteredPublishedPosts, days, defaults }); }, [filterBy, filteredPosts, filteredPublishedPosts, days, defaults]);

  const {
    data: qIsModerator,
    error: isModeratorError,
    isLoading: busyIsModerator,
  } = useQuery( {
      queryKey: queryIsModeratorKey,
      queryFn: fetchQuery,
  } );

  const mutateIsModerator = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryIsModeratorKey
    });