import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { HD_BADGE_COLOR } from '../../theme/tokens';
import { Station } from '../../types/station';
import { isHdStation } from '../../utils/stationQuality';

interface HDBadgeProps {
  station: Pick<Station, 'bitrate'>;
  style?: StyleProp<ViewStyle>;
}

/** A small gold "HD" mark. Renders nothing for stations below HD quality. */
export const HDBadge: React.FC<HDBadgeProps> = ({ station, style }) => {
  if (!isHdStation(station)) return null;

  return (
    <View style={[styles.badge, style]} accessibilityLabel="HD quality">
      <Text style={styles.text}>HD</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: HD_BADGE_COLOR,
  },
  text: {
    color: '#1A1300',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
