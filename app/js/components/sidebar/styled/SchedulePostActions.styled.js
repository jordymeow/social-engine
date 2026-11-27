// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSchedulePostActions = Styled.div`
  background-color: var(--neko-white);
  box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.08);
  padding: 12px 15px;
  border-radius: 8px;

  h1 {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 12px;
  }

  .body {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, auto));
    column-gap: 2px;
    row-gap: 8px;
  }

  /* The grid spaces the buttons; NekoButton's sibling margin would shift every other one. */
  .body .neko-button + .neko-button {
    margin-left: 0;
  }

  .action-button {
    margin: 0;
    padding: 0;
    width: 100%;
  }

  .icon-button {
    justify-content: center;
  }
`;

export { StyledSchedulePostActions }
