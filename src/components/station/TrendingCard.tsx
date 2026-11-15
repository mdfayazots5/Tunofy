import React from 'react';
import { Station } from '../../types/home';
import { VerticalCard } from './VerticalCard';

interface TrendingCardProps {
  station: Station;
  onPress?: (station: Station) => void;
}

/** A station card that also shows its place in the trending list. */
export const TrendingCard: React.FC<TrendingCardProps> = ({ station, onPress }) => (
  <VerticalCard station={station} onPress={onPress} rank={station.rank} />
);
