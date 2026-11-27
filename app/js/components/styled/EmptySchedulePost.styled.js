// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledEmptySchedulePost = Styled.div`
    border-radius: 5px;
    background-color: var(--neko-white);
    box-sizing: border-box;
    color: var(--neko-white);
    cursor: pointer;
    height: 103px;
    width: 100%;
    transition: box-shadow 0.2s ease-in-out;
    background-color: #EAEAEA; 
    border-color: var(--neko-light-gray);
    color: var(--neko-dark-gray);

    &.disabled {
        cursor: pointer;
    }

    & > div {
        height: 100%;
    }

    p {
        margin: 0;
    }

    .header {
        align-items: center;
        box-sizing: border-box;
        display: flex;
        justify-content: space-between;
        padding: 5px 10px;

        .group {
            align-items: center;
            display: flex;
        }
    }

    &.grid {
        .header {
            height: 33.5px;
        }

        .calendar-header {
            display: none;
        }

        .body {
            box-sizing: border-box;
            display: flex;
            height: 70.5px;
            justify-content: center;
        }

        .list-body,
        .calendar-body {
            display: none;
        }
    }

    &.list {
        margin-left: 0;
        height: 43.5px;
        position: relative;

        .header {
            height: 44.5px;
        }

        .calendar-header {
            display: none;
        }

        .body,
        .calendar-body {
            display: none;
        }

        .list-body {
            align-items: center;
            display: flex;
            flex-direction: column;
            height: 100%;
            justify-content: center;
            position: absolute;
            top: 0;
            width: 100%;
        }
    }

    &.calendar {
        margin-left: 0;
        height: 61px;
        position: relative;

        .header {
            display: none;
        }

        .calendar-header {
            display: block;
            height: 43.5px;

            div {
                padding: 6px
            }
        }

        .body,
        .list-body {
            display: none;
        }

        .calendar-body {
            align-items: center;
            display: flex;
            flex-direction: column;
            height: 60px;
            justify-content: center;
            position: absolute;
            top: 0;
            width: 100%;

            p {
                font-size: 10px;
                margin-top: 4px;
                overflow: hidden;
                text-align: center;
                text-overflow: ellipsis;
                white-space: nowrap;
                width: 121px;
            }
        }
    }
`;

export {
    StyledEmptySchedulePost,
}