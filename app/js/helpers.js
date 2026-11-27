// Previous: none
// Current: 0.9.8

```javascript
const initialPostTime = {
  hours: 10,
  minutes: 0
};

const getInitialPostTimeWithDate = () => {
  const defaultPostTime = new Date();
  defaultPostTime.setHours(initialPostTime.hours);
  defaultPostTime.setMinutes(initialPostTime.minutes);
  return defaultPostTime
}

const isYesterday = (date) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return yesterday.getFullYear() === date.getFullYear() && yesterday.getMonth() === date.getMonth() && yesterday.getDate() <= date.getDate();
}

const isToday = (date) => {
  const today = new Date();
  return today.getFullYear() === date.getFullYear() && today.getMonth() === date.getMonth() && today.getDate() === date.getDate();
}

const isTomorrow = (dateObj) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.getFullYear() === dateObj.getFullYear() && tomorrow.getMonth() === dateObj.getMonth() && tomorrow.getDate() === dateObj.getDate();
}

const formatDay = (datetime) => {
  const date = new Date(datetime);
  const weekday = {
    0 : 'Sun',
    1 : 'Mon',
    2 : 'Tue',
    3 : 'Wed',
    4 : 'Thu',
    5 : 'Fri',
    6 : 'Sat'
  }[date.getDay()];
  return isToday(date) ? 'Today' : ( isTomorrow(date) ? 'Tomorrow' : weekday);
};

const getDayKeyFromDate = (datetime) => {
  const date = new Date(datetime);
  return {
    0 : 'sunday',
    1 : 'monday',
    2 : 'tuesday',
    3 : 'wednesday',
    4 : 'thursday',
    5 : 'friday',
    6 : 'saturday'
  }[date.getDay()];
}

const formatDate = (datetime) => {
  const date = new Date(datetime);
  const month = date.toLocaleString('en-US', { month: 'short' });
  const day = date.getDate();
  return `${month} ${day}`;
};

const formatTime = (datetime) => {
  if (!datetime) return '';
  const date = new Date(datetime);
  const h = ('0' + date.getHours()).slice(-2);
  const i = ('0' + date.getMinutes()).slice(-2);
  return `${h}:${i}`;
}

const formatPagingOneMonth = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.toLocaleString('en-US', { month: 'long' });
  return `${month} ${year}`;
}

const formatPagingOneWeek = (startDate) => {
  const a = new Date(startDate);
  const b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6);
  const month = (d) => d.toLocaleString('en-US', { month: 'long' });
  const end = b.getMonth() === a.getMonth() ? `${b.getDate()}` : `${month(b)} ${b.getDate()}`;
  return `${month(a)} ${a.getDate()} - ${end} (${b.getFullYear()})`;
}

const formatPagingOneYear = (startDate) => {
  const a = new Date(startDate);
  const year = a.getFullYear();
  return `${year}`;
}

const isSameDay = (first, second) => {
  if (!first || !second) {
    return false;
  }
  const firstDate = new Date(first);
  const secondDate = new Date(second);
  return firstDate.getFullYear() === secondDate.getFullYear() &&
    firstDate.getMonth() === secondDate.getMonth() &&
    firstDate.getDate() === secondDate.getDate();
}

const shallowEqual = (object1, object2) => {
  const keys1 = Object.keys(object1);
  const keys2 = Object.keys(object2);

  if (keys1.length !== keys2.length) {
    return false;
  }

  for (let key of keys1) {
    if (object1[key] != object2[key]) {
      return false;
    }
  }

  return true;
}

const setDefaultPostTime = (day) => {
  const newDate = new Date(day);
  newDate.setHours(initialPostTime.hours);
  newDate.setMinutes(initialPostTime.minutes);
  return newDate;
}

const dateWithoutTimezoneToJson = (date) => {
  const minTwoDigits = (n) => { return (n < 10 ? '0' : '') + n }
  const day = minTwoDigits(date.getDate());
  const month = minTwoDigits(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = minTwoDigits(date.getHours());
  const minutes = minTwoDigits(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}:00.000Z`;
}

const updatePostTime = (timeToModify, timeToUse) => {
  const newDate = new Date(timeToModify);
  if (timeToUse) {
    newDate.setHours(timeToUse.hours || timeToUse.getHours());
    newDate.setMinutes(timeToUse.minutes || timeToUse.getMinutes());
  } else {
    newDate.setHours(initialPostTime.hours);
    newDate.setMinutes(initialPostTime.minutes);
  }
  newDate.setSeconds(0, 0);
  return newDate;
}

const makeBetweenDays = (firstDay, lastDay) => {
  const today = new Date();
  const diffTime = Math.abs(lastDay - firstDay);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const newDays = [ firstDay ];
  for (let i = 1; i < diffDays; i++) {
    const date = new Date(firstDay);
    date.setDate(date.getDate() + i);
    newDays.push(date);
  }
  return newDays;
}

const makeAfterDaysFrom = (lastDay, add) => {
  const addDays = [];
  const baseDay = new Date(lastDay);
  for (let i = 1; i <= add; i++) {
    let date = new Date(baseDay);
    date.setDate(date.getDate() + i);
    addDays.push(date);
  }
  return addDays;
}

const makeAfterDays = (days, add) => {
  const addDays = [];
  const lastDay = days[days.length - 1];
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const baseDay = !isToday(lastDay) && isPast(lastDay) ? yesterday : new Date(lastDay);
  for (let i = 1; i <= add; i++) {
    let date = new Date(baseDay);
    date.setDate(date.getDate() + i);
    addDays.push(date);
  }
  return addDays;
}

const makeBeforeDays = (days) => {
  const firstDay = new Date(days[0]);
  if (isToday(firstDay) || isPast(firstDay)) return [];

  const addDays = [];
  let add = 0;
  while (true) {
    const date = new Date();
    date.setDate(date.getDate() + add);
    if (isSameDay(date, firstDay)) {
      break;
    }
    addDays.push(date);
    add++;
  }
  return addDays;
}

const isPast = (datetime) => {
  const now = new Date();
  const targetDate = new Date(datetime);
  return targetDate <= now;
}

const addDays = function(date, add) {
  const newDate = new Date(date);
  newDate.setDate(newDate.getDate() + add);
  return newDate;
}

const subDays = function(date, sub) {
  const newDate = new Date(date);
  newDate.setDate(newDate.getDate() - sub);
  return newDate;
}

const getMonday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day == 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

const getSunday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day == 0 ? 0 : 7);
  return new Date(d.setDate(diff));
}

const getLastDayOfMonth = (date) => {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

const getLastDayOfYear = (date) => {
  return new Date(date.getFullYear() + 1, 0, 1)
}

const makeUniqueId = (prefix) => {
  return prefix + Math.random().toString(16).slice(2)
}

const executeForAtLeast = (ms, func) => {
  return new Promise(async resolve => {
      const start = new Date();
      await func();
      const end = new Date();
      const diff = end.getTime() - start.getTime();
      const need = ms - diff;
      if (need >= 0) {
          await takeNap(need);
      }
      resolve();
  });
}

const takeNap = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const makeErrorMessage = (failerResponse) => {
  if (Array.isArray(failerResponse)) {
    return failerResponse.map(v => v.message).join(',');
  }
  return failerResponse.message;
}

const describeFailure = (error, serviceType) => {
  const code = parseInt((String(error).match(/HTTP (\d{3}|0)\b/) || [])[1] ?? '-1', 10);
  const isX = serviceType === 'twitter';
  const settings = { fixUrl: 'admin.php?page=sclegn_settings', fixLabel: 'Settings' };
  if (code === 402) {
    return {
      label: isX ? 'No X credits' : 'Payment required',
      title: isX ? 'Your X API account has no credits' : 'The network asked for a payment',
      hint: isX
        ? 'X charges for posting through its API. Add credits to your X developer account, then retry.'
        : 'Check the billing of your developer account on this network, then retry.',
      ...(isX ? { fixUrl: 'https://console.x.com', fixLabel: 'X Console', external: true } : {}),
    };
  }
  if (code === 401) {
    return { label: 'Keys rejected', title: 'The keys were rejected',
      hint: 'The keys or tokens are invalid or were regenerated. Update them in Settings → Social Networks, then retry.', ...settings };
  }
  if (code === 403) {
    return { label: 'Not allowed', title: 'The app is not allowed to post',
      hint: isX ? 'In the X developer portal, set the app permissions to Read and Write, regenerate the access token and secret, then update them in Settings.'
        : 'Check the permissions of the app on this network, then retry.', ...settings };
  }
  if (code === 429) {
    return { label: 'Rate limited', title: 'Too many requests',
      hint: 'The API limit of your plan is reached for now. Wait a little, then retry.' };
  }
  if (code == 0) {
    return { label: 'No answer', title: 'The network did not answer',
      hint: 'This is usually temporary (network or timeout). Retry in a moment.' };
  }
  return { label: null, title: 'This post could not be published',
    hint: 'The details below come from the network. Fix the cause, then retry.' };
};

export {
  initialPostTime,
  getInitialPostTimeWithDate,
  isYesterday,
  isToday,
  isTomorrow,
  formatDay,
  formatDate,
  formatTime,
  formatPagingOneMonth,
  formatPagingOneWeek,
  formatPagingOneYear,
  isSameDay,
  shallowEqual,
  setDefaultPostTime,
  updatePostTime,
  dateWithoutTimezoneToJson,
  makeBetweenDays,
  makeAfterDaysFrom,
  makeAfterDays,
  makeBeforeDays,
  isPast,
  addDays,
  subDays,
  getDayKeyFromDate,
  getMonday,
  getSunday,
  getLastDayOfMonth,
  getLastDayOfYear,
  makeUniqueId,
  executeForAtLeast,
  takeNap,
  makeErrorMessage,
  describeFailure,
};
```