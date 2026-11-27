// Previous: none
// Current: 0.9.8

```javascript
// React & Vendor Libs
import Styled from "styled-components";

// NekoUI
import {
  twitterColor, instagramColor, facebookColor, linkedinColor, pinterestColor,
  mastodonColor
} from './Common.styled';

const StyledSchedulePost = Styled.div`
    border-radius: 5px;
    background-color: var(--neko-white);
    box-sizing: border-box;
    filter: drop-shadow(0px 0px 2px rgba(0, 0, 0, 0.3));
    cursor: pointer;
    width: 100%;
    overflow-y: hidden;

    &:hover {
        box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.15);
    }

    &.add {
        align-items: center;
        background-color: var(--neko-gray);
        border: 1px solid var(--neko-dark-gray);
        justify-content: center;
        margin: 0 auto;
        width: 85%;
    }

    &.none {
        background-color: var(--neko-disabled-color);
    }

    &.twitter {
        background-color: ${twitterColor};
    }

    &.instagram {
        background-color: ${instagramColor};
    }

    &.facebook {
        background-color: ${facebookColor};
    }

    &.linkedin {
        background-color: ${linkedinColor};
    }

    &.pinterest {
        background-color: ${pinterestColor};
    }

    &.mastodon {
        background-color: ${mastodonColor};
    }

    &.deleted {
        background-color: rgb(236, 236, 236);
        opacity: 0.5;
    }

    &.selected.calendar .body {
        height: 58px;
    }

    &.selected {
        border-width: 2px;
        border-style: solid;
        filter: none;

        &.twitter {
            border-color: ${instagramColor};
        }

        &.instagram {
            border-color: ${instagramColor};
        }

        &.facebook {
            border-color: ${facebookColor};
        }

        &.linkedin {
            border-color: ${linkedinColor};
        }

        &.pinterest {
            border-color: ${pinterestColor};
        }

        &.mastodon {
            border-color: ${mastodonColor};
        }

        &.none {
            border-color: var(--neko-dark-gray);
        }

        .header {
            font-weight: bold;
        }

        &.grid {
            .header {
                height: 31.5px;
            }
            .body {
                height: 67.5px;
            }
        }

        &.list {
            .header {
                height: 29.5px;
            }
        }

    }

    .header {
        align-items: center;
        box-sizing: border-box;
        color: var(--neko-white);
        display: flex;
        height: 33.5px;
        justify-content: space-between;
        padding: 3px 100px 5px 0px;

        .nui-select {
            display: flex;
            align-items: center;

            svg {
                color: var(--neko-white) !important;
            }

            .neko-chevron-wrap {
                svg {
                    color: var(--neko-white) !important;
                }
            }
        }

        svg {
            color: var(--neko-white);
        }

        p {
            margin: 0;
        }

        .group {
            align-items: center;
            display: flex;

            div {
                align-items: center;
                display: flex;
            }
        }

        .thumbnail {
            height: 33.5px;
            width: 33.5px;
        }

        .excerpt {
            opacity: 0.3;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            width: 30%;
        }
    }

    .body {
        background: var(--neko-white);
        box-sizing: border-box;
        display: flex;
        height: 69.5px;
        padding: 9px 15px;
        position: relative;

        .thumbnail {
            height: 83px;
            position: absolute;
            right: 10px;
            top: -23px;
            width: 83px;
        }

        .uploader {
            height: 83px;
            position: absolute;
            right: 10px;
            top: -23px;
            width: 83px;

            > div {
                height: 100%;
            }
        }
    }

    .footer {
        align-items: center;
        box-sizing: border-box;
        color: var(--neko-white);
        display: none;
        min-height: 20px;
        height: auto;
        justify-content: space-between;
        padding: 0;
        position: relative;

        &:empty {
            display: none !important;
        }

        .thumbnail {
            position: absolute;
            height: 83px;
            right: 0;
            bottom: 0;
            width: 83px;
        }

        .uploader {
            position: absolute;
            height: 83px;
            right: 0;
            bottom: 0;
            width: 83px;

            > div {
                height: 100%;
            }
        }

        .neko-select-option {
            height: 100%;
        }

        p {
            margin: 0;
        }
    }

    .thumbnail {
        .thumbnail-content {
            position: relative;
            height: 100%;
            width: 100%;

            &.disabled {
                opacity: 0.5;
                filter: grayscale(100%);
            }

            img {
                height: auto;
                object-fit: cover;
                height: 100%;
                width: 100%;
                border-radius: 5px;
            }

            .thumbnail-content-placeholder {
                align-items: center;
                background-color: rgba(0, 0, 0, 0.4);
                border-radius: 5px;
                display: flex;
                height: 100%;
                justify-content: center;
                position: absolute;
                width: 100%;

                svg {
                    color: var(--neko-white);
                    height: 40px;
                    width: 40px;
                }
            }

            .thumbnail-content-counter {
                background-color: rgba(0, 0, 0, 0.4);
                border-radius: 10px;
                bottom: 4px;
                color: var(--neko-white);
                display: flex;
                flex-direction: column;
                font-size: 10px;
                height: 20px;
                justify-content: center;
                margin: 0;
                position: absolute;
                right: 4px;
                text-align: center;
                width: 20px;
            }

            .thumbnail-content-draft {
                bottom: 0;
                display: flex;
                justify-content: center;
                left: 0;
                opacity: .6;
                position: absolute;
                right: 0;
                top: 0;
            }
        }
    }

    .content {
        flex: 1;
        min-width: 0;
    }

    .status-label {
        display: flex;
        align-items: center;
        gap: 4px;
        margin: 0 80px 3px 0;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        svg {
            flex-shrink: 0;
        }
    }

    .text {
        margin: 0;
        margin-right: 80px;
        font-size: 13px;
        line-height: 17px;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        overflow: hidden;
    }

    .sns-icon {
        color: var(--neko-white);
        display: flex;
        justify-content: center;
        margin-right: 9px;
    }

    .button {
        font-size: 12px;
        margin-left: 8px;

        &.danger {
            color: var(--neko-white);
        }
    }

    .service {
        color: var(--neko-white);

        &.twitter {
            div {
                background-color: ${twitterColor};
            }
        }

        &.facebook {
            div {
                background-color: ${facebookColor};
            }
        }

        &.instagram {
            div {
                background-color: ${instagramColor};
            }
        }

        &.linkedin {
            div {
                background-color: ${linkedinColor};
            }
        }

        &.pinterest {
            div {
                background-color: ${pinterestColor};
            }
        }

        &.mastodon {
            div {
                background-color: ${mastodonColor};
            }
        }

        &.none {
            div {
                background-color: var(--neko-dark-gray);
            }
        }

        &.show-options {
            background-color: inherit;
        }

        div {
            border: 0;
        }

        .nui-option {
            margin-top: 28px;
            padding-top: 0;
            width: auto;
        }

        svg, .neko-chevron-wrap svg {
            color: var(--neko-white) !important;
        }

        .neko-chevron-wrap {
            margin-left: 5px;
        }
    }

    [data-is-disabled="disabled"] .nui-switch-slider {
        cursor: pointer;
    }


    &.create-post-modal {
        height: fit-content;
        margin-bottom: 8px;

        .header {
            padding-right: 190px;
        }

        .body {
            height: fit-content;

            .thumbnail,
            .uploader {
                height: 146px;
                width: 146px;
            }
        }
    }

    &.grid {
        .header {
            border-radius: 5px 5px 0 0;
        }
        .body {
            border-radius: 0 0 5px 5px;
        }
    }

    &.list {
        margin-left: 0;
        height: 33.5px;

        .header {
            border-radius: 5px;
            padding: 0 0 0 15px;
            overflow: hidden;
        }

        .body {
            display: none;
        }

        .footer {
            display: none;
        }
    }

    &.calendar {
        height: 61px;
        position: relative;
        z-index: 1;

        .header,
        .footer {
            display: none;
        }

        .body {
            border-radius: 0 5px 5px 0;
            height: 61px;
            margin-left: 4px;
            padding: 6px 40px 6px 8px;

            .thumbnail,
            .uploader {
                border-radius: 0 5px 5px 0;
                height: 100%;
                overflow: hidden;
                right: 0;
                top: 0;
                width: 32px;
                z-index: 9;
            }
        }

        .body p.text {
            margin-right: 0;
            font-size: 11px;
            line-height: 15px;
            -webkit-line-clamp: 2;
        }
    }

    &.calendar .status-label {
        font-size: 11px;
        line-height: 14px;
        margin: 0 0 2px 0;
        gap: 4px;
    }

    .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-right: 6px;
        padding: 2px 8px 2px 6px;
        border-radius: 999px;
        background: var(--neko-white);
        font-size: 11px;
        font-weight: 600;
        line-height: 16px;
        white-space: nowrap;

        &.published, &.published svg {
            color: var(--neko-green);
        }

        &.failed, &.failed svg {
            color: var(--neko-red);
        }
    }

    &.status-published {
        .status-label {
            color: var(--neko-green);
        }

        &.calendar .body p.text {
            -webkit-line-clamp: 3;
        }
    }

    &.post-error {
        background-color: var(--neko-red);

        .body {
            background-color: var(--neko-red);
            color: var(--neko-white);
        }

        .text {
            color: rgba(255, 255, 255, 0.8);
        }

        .service div {
            background-color: var(--neko-red);
        }

        &.selected {
            border-color: color-mix(in oklab, var(--neko-red) 70%, white);
        }

        &.calendar {
            .body {
                margin-left: 0;
                padding-right: 8px;
            }

            .body p.text {
                -webkit-line-clamp: 2;
            }
        }
    }
`;
export {
  StyledSchedulePost,
};
```