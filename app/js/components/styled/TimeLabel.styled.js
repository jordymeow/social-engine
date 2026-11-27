// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledTimeLabel = Styled.div`
    align-items: center;
    display: flex;
    margin-bottom: 2px;

    .delete-button {
        cursor: pointer;
        border-radius: 7.5px;
        margin-left: 4px;

        &:hover {
            background: var(--neko-gray-98);
        }
    }
`;

export { StyledTimeLabel };
