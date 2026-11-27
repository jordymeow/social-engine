// Previous: none
// Current: 0.9.8

const prefix = sclegn_social_engine.prefix;
const domain = sclegn_social_engine.domain;
const restUrl = sclegn_social_engine.rest_url.replace(/\/+$/, "");
const apiUrl = sclegn_social_engine.api_url.replace(/\/+$/, "");
const pluginUrl = sclegn_social_engine.plugin_url.replace(/\/+$/, "");
const isPro = sclegn_social_engine.is_pro === '1';
const isRegistered = isPro && sclegn_social_engine.is_registered === '1';
const versionInfo = sclegn_social_engine.version_info || null;
const restNonce = sclegn_social_engine.rest_nonce;
const postTypes = sclegn_social_engine.post_types;
const postTags = sclegn_social_engine.post_tags;
const languages = sclegn_social_engine.languages;
const options = sclegn_social_engine.options;
const accounts = options.accounts;

const schedulePostStatus = {
    publish: 'ready',
    future: 'ready',
    draft: 'draft'
};

const switchStatuses = {
    ready: 'Ready',
    draft: 'Draft',
};

const snsConditions = {
    facebook: {
        maxImagesPost: 4, // Could not find the information. Set default.
        maxTextLength: 2200,
    },
    instagram: {
        maxImagesPost: 10,
        maxTextLength: 2200,
    },
    twitter: {
        maxImagesPost: 4,
        maxTextLength: 280,
    },
    twitter_blue_badge: {
        maxImagesPost: 4,
        maxTextLength: 10000,
    },
    linkedin: {
        maxImagesPost: 4, // Could not find the information. Set default.
        maxTextLength: 3000,
    },
    pinterest: {
        maxImagesPost: 1, // Could not find the information. But assume one image per pin.
        maxTextLength: 500,
    },
    mastodon: {
        maxImagesPost: 4,
        maxTextLength: 500,
    },
}

const postTimeDays = {
    everyday: 'Everyday',
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday'
}

const getAccount = (accountId) => accounts.find(v => v.accountId === accountId);

const getMaxTextLength = (serviceType, accountId) => {
    if (!serviceType || !accountId) return 280;
    if (serviceType !== 'twitter') return snsConditions[serviceType].maxTextLength;

    const service = options.services.find(v => v.id === accountId);
    const key = service?.blue_badge ? 'twitter_blue_badge' : 'twitter';
    return snsConditions[key].maxTextLength;
}




export { prefix, domain, apiUrl, restUrl, pluginUrl, isPro, isRegistered, versionInfo, restNonce, accounts,
    schedulePostStatus, switchStatuses, snsConditions, postTimeDays, getAccount,
    postTypes, postTags, languages, options, getMaxTextLength };
