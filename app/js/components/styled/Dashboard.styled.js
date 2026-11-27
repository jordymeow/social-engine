// Previous: none
// Current: 0.9.8

```javascript
// React & Vendor Libs
import Styled from "styled-components";

// NekoUI
import { NekoPage } from '@neko-ui';
import { twitterColor, instagramColor, facebookColor, linkedinColor,
  pinterestColor, mastodonColor } from './Common.styled';
    
const dayColor = '#8A8888';
const disabledColor = '#CACACA';

const DashboardPage = Styled(NekoPage)`
    background-color: transparent;

    &.list {
        h2 {
            font-size: 14px;
            font-weight: bold;
        }

        .add-button {
            height: 24px;
            width: 24px;

            span {
                font-size: 20px;
                margin-top: -3px;
            }
        }
    }

    .schedule-posts {
        padding: 32px 0 0 30px;
        overflow: hidden;
    }

    .schedule-posts-header {
        background: #ffffff;
        margin: -32px 0px 10px -30px;
        padding: 5px 0 -5px 0;
        border-bottom: 1px solid #f0f0f1;
        border-top: 1px solid #f0f0f1;

        .schedule-posts-header-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 30px;
        }

        .schedule-posts-header-paging {
            border-bottom: 1px solid #f0f0f1;
        }

        .schedule-posts-header-filters {
        }

        .schedule-post-filters {
            .schedule-post-filter {
                &::after {
                    padding: 0 10px;
                }
            }
        }
        .schedule-post-filter-service {
            margin-left: 16px;
            width: 180px;
        }

        .schedule-post-filter.filter-failed {
            color: var(--neko-red);
        }

        .next-post {
            font-size: 13px;
            cursor: pointer;
            white-space: nowrap;
        }
    }

    .empty-period {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin: 0 30px 15px 0;
        padding: 12px 16px;
        border-radius: 8px;
        background: var(--neko-white);
        border: 1px dashed color-mix(in oklab, var(--neko-main-color) 35%, transparent);

        p {
            margin: 0;
        }
    }

    .schedule-post-lists {
        max-height: calc(100vh - 270px);
        overflow: auto;
        margin-top: -10px;
        margin-right: -1px;
        padding-top: 15px;
    }

    .schedule-post-list-container {
        align-items: flex-start;
        display: flex;
        flex-direction: row;
        margin-bottom: 20px;

        .schedule-post-list-header {
            padding-right: 10px;
            margin: 0;
            text-transform: uppercase;
            width: 10%;
            min-width: 10%;

            h2 {
                font-size: 16px;
                font-weight: bold;
                line-height: 1.2;
                margin: 0 4px 0 0;
            }

            span {
                color: ${dayColor};
                font-size: 12px;
                font-weight: bold;
                line-height: 1.2;
            }

            .schedule-post-list-header-date {
                display: flex;
                align-items: center;
            }
        }

        .schedule-post-list {
            border-left: 2px solid #ABABAB;
            margin: 0;
            padding-left: 10px;
            padding: 0 10px;
            width: 90%;
            min-width: 80%;
            min-height: 50px;
        }

        .schedule-post-list-item {
            align-items: center;
            display: flex;
            margin-bottom: 10px;

            > div {
                width: 100%;
            }

            &:last-child {
                margin-bottom: 0;
            }
        }
    }

    .sidebar {
        background-color: #183349;
        box-sizing: border-box;
        height: 100%;
        padding: 13px 16px;
        max-width: 325px;
        width: 325px;

        .nui-button {
            padding: 0 5px;
        }

        
    }

    .sidebar::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            opacity: 0.1;
            background-image: repeating-linear-gradient(-45deg, transparent, transparent 20px, rgba(255, 255, 255, 0.1) 20px, rgba(255, 255, 255, 0.1) 40px);
            background-position: 0 0;
            background-size: 56.57px 56.57px;
            pointer-events: none;
            z-index: 1;
        }

    .drag-over {
        background-color: var(--neko-gray-30);
        color: var(--neko-white);
    }

    .neko-modal-edit-time {
        .content-container {
            text-align: center;
        }
    }

    .zoom-photo-modal {
        height: 85vh;
        overflow: hidden;
        & > div {
            height: 100%;
            width: 100%;
        }
        .content-container {
            height: 100%;
            margin-top: 0;
        }
    }

    .rbc-event {
        &.twitter {
            background-color: ${instagramColor};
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

        &.disabled {
            background-color: ${disabledColor};
        }
    }
`;

export { DashboardPage };
```