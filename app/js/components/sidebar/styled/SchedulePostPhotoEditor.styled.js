// Previous: none
// Current: 0.9.8

// React & Vendor Libs
import Styled from "styled-components";

const StyledSchedulePostPhotoEditor = Styled.div`
    background-color: var(--neko-white);
    box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.08);
    padding: 12px 15px;
    border-radius: 8px;

    h1 {
        font-size: 14px;
        font-weight: bold;
        margin-bottom: 12px;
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

    .thumbnails {
        display: flex;
        flex-wrap: wrap;
        flex-direction: column;
        height: 185px;

        &.grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            height: auto;

            .thumbnail {
                height: 100%;
                width: 100%;
            }
        }

        .thumbnail {
            box-sizing: border-box;
            height: 50%;
            overflow: hidden;
            position: relative;
            width: 60%;

            &.single {
                height: 100%;
                width: 100%;
            }

            &.full {
                height: 100%;
            }

            &:hover {
                .remove-button,
                .zoom-button {
                    display: block;
                }
            }
        }

        .thumbnail-part {
            cursor: pointer;
            box-sizing: border-box;
            padding-bottom: 2px;
            padding-right: 2px;

            &.is-locked {
                cursor: pointer;
            }
        }

        img {
            object-fit: cover;
            width: 100%;
            height: 100%;
            transition: all .5s;
            border-radius: 4px;

            &:hover {
                transform: scale(1.08);
            }
        }

        .remove-button {
            background-color: rgba(0, 0, 0, 0.4);
            border-radius: 30px;
            border: 0;
            cursor: pointer;
            display: none;
            height: 30px;
            position: absolute;
            top: 2px;
            right: 2px;
            width: 30px;
        }

        .zoom-button {
            background-color: rgba(0, 0, 0, 0.4);
            border-radius: 30px;
            border: 0;
            cursor: pointer;
            display: none;
            height: 30px;
            position: absolute;
            top: 2px;
            left: 2px;
            width: 30px;
        }
    }

    .uploader {
        display: flex;
        justify-content: flex-start;
        padding: 20px;
    }
`;

export { StyledSchedulePostPhotoEditor }