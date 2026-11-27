// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSchedulePostStats = Styled.div`
    margin-bottom: 16px;
    background-color: var(--neko-white);
    box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.08);
    padding: 12px 15px;
    border-radius: 8px;

    .header {
      display: flex;
      justify-content: space-between;

      h1 {
        font-size: 14px;
        font-weight: bold;
        margin-bottom: 12px;
      }

      align-items: flex-start;
    }

    .stats-error {
      margin: 10px 0 0 0;
      font-size: 12px;
      color: var(--neko-red);
    }
`;

export { StyledSchedulePostStats };
