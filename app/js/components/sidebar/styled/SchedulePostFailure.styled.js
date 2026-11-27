// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSchedulePostFailure = Styled.div`
    margin-bottom: 16px;
    padding: 12px 15px;
    border-radius: 8px;
    background-color: color-mix(in oklab, var(--neko-red) 8%, var(--neko-white));
    border: 1px solid color-mix(in oklab, var(--neko-red) 35%, transparent);

    .failure-title h1 {
        font-size: 14px;
        font-weight: bold;
        margin: 0 0 6px 0;
        color: var(--neko-red);
    }

    .failure-hint {
        margin: 0 0 10px 0;
        font-size: 13px;
        line-height: 1.45;
    }

    .failure-details {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        line-height: 1.5;
        padding: 8px 10px;
        border-radius: 6px;
        background-color: var(--neko-white);
        color: var(--neko-gray-30, #555);
        max-height: 120px;
        overflow-y: auto;
        word-break: break-word;
        margin-bottom: 10px;
    }

    .failure-retry {
        margin: 0 0 10px 0;
        font-size: 12px;
        color: var(--neko-red);
        font-weight: 600;
    }

    .failure-actions {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
        gap: 8px;

        .neko-button + .neko-button {
            margin-left: 0;
        }
    }

    .failure-logs {
        display: inline-block;
        margin-top: 10px;
        font-size: 12px;
        cursor: pointer;
    }
`;

export { StyledSchedulePostFailure };
