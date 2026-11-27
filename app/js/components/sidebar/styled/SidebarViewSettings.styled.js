// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSidebarViewSettings = Styled.div`
  background-color: var(--neko-white);
  box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.08);
  padding: 12px 15px;

  h1 {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 12px;
  }

  .body {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, auto));
    column-gap: 2px;
    row-gap: 2px;
  }

  .action-button {
    margin: 0;
    font-size: 10px;
    font-weight: bold;
    padding: 0;
    text-transform: uppercase;
    width: 100%;
  }
`;

export { StyledSidebarViewSettings }
