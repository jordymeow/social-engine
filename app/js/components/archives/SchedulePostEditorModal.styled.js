// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

// NekoUI
import { NekoModal } from '@neko-ui';

export const draftColor = '#F5A200';
export const backgroundColor = '#227DD1';
export const blueColor = '#0061BA';

const StyledSchedulePostEditorModal = Styled(NekoModal)`
    background-color: ${blueColor} !important;
    padding: 0 !important;

    .upload {
        background: rgba(255, 255, 255, 0.2);
        border: none;

        svg {
            display: none;
        }
    }

    .header {
        padding: 15px 15px 0 15px;

        h1 {
            color: var(--neko-white);
        }
    }

    .body {
        display: flex;
        margin-bottom: 16px;
        padding: 0 15px;
    }

    .footer {
        display: flex;
        height: 40px;
        padding: 15px;
    }

    .left-content {
        width: 300px;
    }

    .right-content {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        margin-left: 20px;
    }

    .button {
        border: 0;
        border-radius: 10px;
        color: var(--neko-white);
        font-size: 14px;
        text-align: center;
        height: auto;
        padding: 6px 10px;

        &:hover {
            border: 0;
            color: var(--neko-white);
        }

        &.danger {
            font-size: 12px;
        }

        &.mark-as-ready {
            margin-bottom: 8px;
            width: 130px;
        }

        &.duplicate {
            width: 130px;
        }

        &.publish {
            font-size: 12px;
            margin-left: auto;
            margin-right: 8px;
        }
    }

    .thumbnail-container {
        display: flex;
        flex-wrap: wrap;
        margin-bottom: 16px;
        width: 190px;

        .thumbnail {
            height: 80px;
            margin-bottom: 10px;
            margin-right: 10px;
            overflow: hidden;
            position: relative;
            width: 90px;

            &:hover {
                .remove-button {
                    display: block;
                }
            }
        }

        img {
            object-fit: cover;
            width: 100%;
            height: auto;
            transition: all .1s;
        }

        .remove-button {
            background-color: rgba(0, 0, 0, 0.4);
            cursor: pointer;
            display: none;
            position: absolute;
            top: 0;
            right: 0;
        }
    }

    .button-group {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
    }

    .service {
        border: 2px solid var(--neko-blue)};
        border-radius: 10px;
        margin-top: 20px;

        > div {
            box-sizing: border-box;
            border: 0;
            padding-top: 1px;
            padding-bottom: 1px;
        }

        div {
            border-radius: 10px;
        }
    }

    .react-datepicker-wrapper {
        width: 100%;

        input {
            border: 2px solid var(--neko-blue)};
            border-radius: 10px;
            padding-top: 1px;
            padding-bottom: 1px;
            width: 100%;
        }
    }

    .content {
        margin-top: 20px;

        textarea {
            border-radius: 10px;
            height: 115px;
        }
    }

    .divider {
        margin: 37px 5px 0;
        border: 2px solid rgba(255, 255, 255, 0.3);
    }
`;

export { StyledSchedulePostEditorModal }