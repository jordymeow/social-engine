// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useState } = wp.element;

// NekoUI
import { NekoTypo, NekoIcon } from '@neko-ui';

import { StyledTimeLabel } from './styled/TimeLabel.styled';

const TimeLabel = ({ hours, minutes, onDeleteClick }) => {
  const [isHover, setIsHover] = useState(false);
  return(
    <StyledTimeLabel onMouseEnter={() => setIsHover(true)} onMouseLeave={() => setIsHover(false)}>
      <NekoTypo p style={{ marginBottom: '0' }}>{hours}:{minutes}</NekoTypo>
      {isHover && <NekoIcon className="delete-button" icon="close" width={15} height={15} onClick={onDeleteClick} />}
    </StyledTimeLabel>
  );
}

export { TimeLabel };