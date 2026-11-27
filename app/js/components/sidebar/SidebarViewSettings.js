// Previous: none
// Current: 0.9.8

const { useMemo } = wp.element;

import { NekoTypo, NekoCheckbox } from "@neko-ui";

import { StyledSchedulePostActions } from "./styled/SchedulePostActions.styled";
import useSocialContext from "../../context";

const SidebarViewSettings = ({ ...rest }) => {
  const { displaySettings, filterBy } = useSocialContext();
  const { updateDisplaySettings } = useSocialContext();

  const onUpdateSettings = async (value, name) => {
    await updateDisplaySettings({ ...displaySettings, [name]: value });
  }

  return (
    <>
      <StyledSchedulePostActions {...rest}>
        <div className="header">
          <NekoTypo h1>Display</NekoTypo>
        </div>
        <div className="body">
          <NekoCheckbox name="hidePastDays" label="Hide Past Days" value="1"
            disabled={filterBy === 'published'}
            checked={displaySettings?.hidePastDays} onChange={onUpdateSettings} />
        </div>
      </StyledSchedulePostActions>

      <StyledSchedulePostActions {...rest} style={{ marginTop: '10px' }}>
        <div className="header">
          <NekoTypo h1>How to Read It</NekoTypo>
        </div>
        <div className="body" style={{ display: 'block' }}>
          <NekoTypo p style={{ fontSize: '13px', lineHeight: '1.6', margin: 0 }}>
            <strong>All</strong> is your timeline: what went out, what failed, what's coming, and the empty slots ahead.
          </NekoTypo>
          <NekoTypo p style={{ fontSize: '13px', lineHeight: '1.6', margin: '8px 0 0 0' }}>
            <strong>White</strong> posts are upcoming: they will be published at their time.
          </NekoTypo>
          <NekoTypo p style={{ fontSize: '13px', lineHeight: '1.6', margin: '8px 0 0 0' }}>
            <strong>Green ✓</strong> posts are published.
          </NekoTypo>
          <NekoTypo p style={{ fontSize: '13px', lineHeight: '1.6', margin: '8px 0 0 0' }}>
            <strong>Red</strong> posts failed. Click one to see why and retry.
          </NekoTypo>
        </div>
      </StyledSchedulePostActions>
    </>
  );
};

export default SidebarViewSettings;
