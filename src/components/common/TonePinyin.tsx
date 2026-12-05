import React from 'react';
import { useApp } from '../../context/AppContext';
import { getToneColorClass, parsePinyinToSegments } from '../../utils/toneParser';

interface TonePinyinProps {
  pinyin: string;
  className?: string;
  forceColors?: boolean;
}

export const TonePinyin: React.FC<TonePinyinProps> = ({
  pinyin,
  className = '',
  forceColors,
}) => {
  const { state } = useApp();
  const enabled = forceColors !== undefined ? forceColors : state.toneColorsEnabled;
  const segments = parsePinyinToSegments(pinyin);

  return (
    <span className={className}>
      {segments.map((seg, i) => (
        <span key={i} className={getToneColorClass(seg.tone, enabled)}>
          {seg.text}
        </span>
      ))}
    </span>
  );
};
