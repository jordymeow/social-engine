// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledHashtagsManager = Styled.div`

    .hashtags-manager-editor {
        text-align: right;

        .nui-settings-head {
            display: flex;
            justify-content: center;
            flex-direction: column;
        }

        .add-button {
            margin-top: 15px;
        }
    }

    .hashtags-manager-list {
        .hashtags-manager-list-item {
            align-items: center;
            display: flex;
            justify-content: space-between;
        }
    }

    .hashtags-group-name {
        font-weight: bold;
    }
`;

export { StyledHashtagsManager }
