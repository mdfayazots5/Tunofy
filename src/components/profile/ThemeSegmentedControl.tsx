import React from 'react';
import { ThemeMode } from '../../theme/types';
import { SegmentedControl } from '../common/SegmentedControl';

interface ThemeSegmentedControlProps {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
}

const OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

export const ThemeSegmentedControl: React.FC<ThemeSegmentedControlProps> = ({
  value,
  onChange,
}) => (
  <SegmentedControl
    options={OPTIONS}
    value={value}
    onChange={onChange}
    accessibilityLabel="Theme"
  />
);
