// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSchedulePostTextEditor = Styled.div`
    background-color: var(--neko-white);
    box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.08);
    padding: 12px 15px;
    border-radius: 8px;

    h1 {
        font-size: 14px;
        font-weight: bold;
        margin-bottom: 0;
    }

    .header {
        align-items: center;
        display: flex;
        justify-content: space-between;
        margin-bottom: 12px;
    }

    .footer {
        width: 100%;
    }

    .button {
        border: 1px solid black;
        border-radius: 0;
        color: black;
        font-size: 12px;
        font-weight: bold;
        margin-top: 12px;
        text-transform: uppercase;
        width: 100%;

        &:hover {
            color: black;
        }
    }
`;

export { StyledSchedulePostTextEditor }
