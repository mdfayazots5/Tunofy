import React, { useEffect, useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text,
  TSpan,
} from 'react-native-svg';
import { CoverPalette, coverInk } from '../../theme/tokens';
import {
  ArtLayer,
  ArtShape,
  CoverSpec,
  InkRole,
  LockupLine,
  LockupSuffix,
  canvasWidthFor,
  coverSpecFor,
  layerFrame,
  layerOrigin,
  lockupFor,
  needleShapes,
} from '../../utils/stationArt';
import { COVER_FONT_FAMILY } from './coverFont';

/** Under this many points a cover is too small for a title and shows just the monogram. */
export const COVER_COMPACT_BELOW = 80;

interface StationCoverProps {
  /** The station's name: it decides the whole design. */
  name: string;
  /** `tile` is a square cover with its title; `backdrop` fills any box with the design only. */
  variant?: 'tile' | 'backdrop';
  /** Side of a tile, in points. Under `COVER_COMPACT_BELOW` it shows a monogram. */
  size?: number;
  /** Width divided by height of the box a backdrop fills. */
  aspect?: number;
  /** Move: the lights drift, the motif turns or slides, the tuning needle searches. */
  live?: boolean;
}

const inkColor = (ink: InkRole, palette: CoverPalette): string => {
  switch (ink) {
    case 'light':
      return coverInk.light;
    case 'accent':
      return palette.accent;
    case 'glow':
      return palette.glow;
    default:
      return palette.to;
  }
};

const ShapePath: React.FC<{ shape: ArtShape; palette: CoverPalette; glowId?: string }> = ({
  shape,
  palette,
  glowId,
}) => {
  if (shape.mode === 'stroke') {
    return (
      <Path
        d={shape.d}
        fill="none"
        stroke={inkColor(shape.ink, palette)}
        strokeWidth={shape.width ?? 1}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={shape.opacity}
      />
    );
  }
  if (shape.mode === 'glow' && glowId) {
    return <Path d={shape.d} fill={`url(#${glowId})`} opacity={shape.opacity} />;
  }
  return <Path d={shape.d} fill={inkColor(shape.ink, palette)} opacity={shape.opacity} />;
};

/** Gradient fills for the soft lights: the ink at full strength in the middle, clear at the rim. */
const GlowDefs: React.FC<{ layer: ArtLayer; palette: CoverPalette; uid: string }> = ({
  layer,
  palette,
  uid,
}) => (
  <>
    {layer.shapes.map((shape, index) => (
      <RadialGradient key={index} id={`${uid}g${index}`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={inkColor(shape.ink, palette)} stopOpacity="1" />
        <Stop offset="1" stopColor={inkColor(shape.ink, palette)} stopOpacity="0" />
      </RadialGradient>
    ))}
  </>
);

const GlowShapes: React.FC<{ layer: ArtLayer; palette: CoverPalette; uid: string }> = ({
  layer,
  palette,
  uid,
}) => (
  <>
    {layer.shapes.map((shape, index) => (
      <ShapePath key={index} shape={shape} palette={palette} glowId={`${uid}g${index}`} />
    ))}
  </>
);

const FieldDefs: React.FC<{ spec: CoverSpec; uid: string }> = ({ spec, uid }) => (
  <>
    <LinearGradient
      id={`${uid}f`}
      x1={spec.gradient.x1}
      y1={spec.gradient.y1}
      x2={spec.gradient.x2}
      y2={spec.gradient.y2}
    >
      <Stop offset="0" stopColor={spec.palette.from} />
      <Stop offset="1" stopColor={spec.palette.to} />
    </LinearGradient>
    <LinearGradient id={`${uid}l`} x1="0" y1="0" x2="0.9" y2="0.9">
      <Stop offset="0" stopColor={coverInk.light} stopOpacity="0.18" />
      <Stop offset="0.5" stopColor={coverInk.light} stopOpacity="0" />
    </LinearGradient>
  </>
);

/** The flat colour and the soft sheen across the top-left that every cover starts from. */
const Field: React.FC<{ spec: CoverSpec; uid: string }> = ({ spec, uid }) => (
  <Rect x={0} y={0} width={spec.width} height={spec.height} fill={`url(#${uid}f)`} />
);

const Sheen: React.FC<{ spec: CoverSpec; uid: string }> = ({ spec, uid }) => (
  <Rect x={0} y={0} width={spec.width} height={spec.height} fill={`url(#${uid}l)`} />
);

/** The huge faint frequency or monogram of a wide banner. */
const Watermark: React.FC<{ spec: CoverSpec }> = ({ spec }) =>
  spec.watermark === null ? null : (
    <Text
      x={spec.watermark.x}
      y={spec.watermark.y}
      fontSize={spec.watermark.size}
      fontWeight="800"
      fontFamily={COVER_FONT_FAMILY}
      textAnchor="end"
      fill={coverInk.light}
      fillOpacity={0.14}
    >
      {spec.watermark.text}
    </Text>
  );

const ScrimDefs: React.FC<{ uid: string }> = ({ uid }) => (
  <LinearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1">
    <Stop offset="0.34" stopColor={coverInk.dark} stopOpacity="0" />
    <Stop offset="1" stopColor={coverInk.dark} stopOpacity="0.5" />
  </LinearGradient>
);

const Label: React.FC<{
  line: LockupLine;
  weight: '700' | '800';
  spacing?: number;
  opacity?: number;
  /** A smaller word set right after the text, on the same baseline ("FM" after "98.3"). */
  tail?: LockupSuffix | null;
}> = ({ line, weight, spacing, opacity = 1, tail = null }) => {
  const content =
    tail === null
      ? line.text
      : [
          <TSpan key="text">{line.text}</TSpan>,
          <TSpan key="tail" fontSize={tail.size} dx={tail.gap} fillOpacity={0.92}>
            {tail.text}
          </TSpan>,
        ];
  return (
    <>
      <Text
        x={line.x + 0.5}
        y={line.y + 0.7}
        fontSize={line.size}
        fontWeight={weight}
        fontFamily={COVER_FONT_FAMILY}
        letterSpacing={spacing}
        fill={coverInk.dark}
        fillOpacity={0.3}
      >
        {content}
      </Text>
      <Text
        x={line.x}
        y={line.y}
        fontSize={line.size}
        fontWeight={weight}
        fontFamily={COVER_FONT_FAMILY}
        letterSpacing={spacing}
        fill={coverInk.light}
        fillOpacity={opacity}
      >
        {content}
      </Text>
    </>
  );
};

/** The title: the frequency or the name, a small line above it, and the tuning strip. */
const Lockup: React.FC<{ spec: CoverSpec; uid: string; needle: boolean }> = ({
  spec,
  uid,
  needle,
}) => {
  const lockup = useMemo(() => lockupFor(spec.text), [spec]);
  return (
    <>
      <Rect x={0} y={0} width={spec.width} height={spec.height} fill={`url(#${uid}s)`} />
      {lockup.kicker && <Label line={lockup.kicker} weight="700" spacing={1.1} opacity={0.9} />}
      {lockup.lines.map((line, index) => (
        <Label key={index} line={line} weight="800" tail={index === 0 ? lockup.suffix : null} />
      ))}
      <ShapePath shape={spec.strip} palette={spec.palette} />
      {needle &&
        needleShapes(spec.needleX).map((shape, index) => (
          <ShapePath key={index} shape={shape} palette={spec.palette} />
        ))}
    </>
  );
};

/** One or two letters, centred, for covers too small to carry a title. */
const Monogram: React.FC<{ spec: CoverSpec }> = ({ spec }) => {
  const letters = spec.text.monogram;
  const size = Array.from(letters).length > 1 ? 40 : 52;
  const y = 50 + size * 0.36;
  const common = {
    x: spec.width / 2,
    fontSize: size,
    fontWeight: '800' as const,
    fontFamily: COVER_FONT_FAMILY,
    textAnchor: 'middle' as const,
  };
  return (
    <>
      <Text {...common} y={y + 0.9} fill={coverInk.dark} fillOpacity={0.28}>
        {letters}
      </Text>
      <Text {...common} y={y} fill={coverInk.light}>
        {letters}
      </Text>
    </>
  );
};

/** A cover drawn once, as one picture. Used for every card that is not playing. */
const StaticCover: React.FC<{
  spec: CoverSpec;
  uid: string;
  mode: 'title' | 'monogram' | 'bare';
}> = ({ spec, uid, mode }) => (
  <Svg
    width="100%"
    height="100%"
    viewBox={`0 0 ${spec.width} ${spec.height}`}
    preserveAspectRatio="xMidYMid slice"
  >
    <Defs>
      <FieldDefs spec={spec} uid={uid} />
      <GlowDefs layer={spec.glow} palette={spec.palette} uid={uid} />
      {mode === 'title' && <ScrimDefs uid={uid} />}
    </Defs>
    <Field spec={spec} uid={uid} />
    <Sheen spec={spec} uid={uid} />
    <Watermark spec={spec} />
    <GlowShapes layer={spec.glow} palette={spec.palette} uid={uid} />
    {spec.layers.map((layer, layerIndex) =>
      layer.shapes.map((shape, index) => (
        <ShapePath key={`${layerIndex}-${index}`} shape={shape} palette={spec.palette} />
      )),
    )}
    {mode === 'title' && <Lockup spec={spec} uid={uid} needle />}
    {mode === 'monogram' && <Monogram spec={spec} />}
  </Svg>
);

/** Where the canvas sits inside a box, the way `slice` places it: scale and offsets in points. */
interface Placement {
  unit: number;
  left: number;
  top: number;
}

/**
 * One moving layer: its own picture on a frame larger than the cover, turned, slid or swelled
 * by the UI thread. Runs only while the station is playing.
 */
const MovingLayer: React.FC<{
  layer: ArtLayer;
  spec: CoverSpec;
  uid: string;
  placement: Placement;
  glow?: boolean;
}> = ({ layer, spec, uid, placement, glow }) => {
  const { motion } = layer;
  const frame = layerFrame(motion, spec.width, spec.height);
  const [fx, fy, fw, fh] = frame;
  const { unit, left, top } = placement;
  const width = spec.width;
  const progress = useSharedValue(0);
  const loops = motion.type === 'slide' || motion.type === 'spin';
  const ms = motion.type === 'none' ? 1000 : motion.ms;

  useEffect(() => {
    if (motion.type === 'none') return undefined;
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: ms, easing: loops ? Easing.linear : Easing.inOut(Easing.sin) }),
      -1,
      !loops,
    );
    return () => cancelAnimation(progress);
  }, [loops, motion.type, ms, progress]);

  const animated = useAnimatedStyle(() => {
    const t = progress.value;
    switch (motion.type) {
      case 'slide':
        return { transform: [{ translateX: motion.dir * t * width * unit }] };
      case 'spin':
        return { transform: [{ rotate: `${motion.dir * t * 360}deg` }] };
      case 'pulse':
        return { transform: [{ scale: 1 + (motion.to - 1) * t }], opacity: 1 - 0.3 * t };
      case 'rise':
        return { transform: [{ scaleY: 1 - (1 - motion.to) * t }] };
      case 'float':
        return {
          transform: [
            { translateX: motion.dx * unit * (2 * t - 1) },
            { translateY: motion.dy * unit * (2 * t - 1) },
          ],
        };
      default:
        return {};
    }
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: left + fx * unit,
          top: top + fy * unit,
          width: fw * unit,
          height: fh * unit,
          transformOrigin: layerOrigin(motion, frame),
        },
        animated,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`${fx} ${fy} ${fw} ${fh}`}>
        {glow && (
          <Defs>
            <GlowDefs layer={layer} palette={spec.palette} uid={uid} />
          </Defs>
        )}
        {glow ? (
          <GlowShapes layer={layer} palette={spec.palette} uid={uid} />
        ) : (
          layer.shapes.map((shape, index) => (
            <ShapePath key={index} shape={shape} palette={spec.palette} />
          ))
        )}
      </Svg>
    </Animated.View>
  );
};

/** The needle of the tuning strip searches a little either side of the station. */
const NEEDLE_LAYER = (x: number): ArtLayer => ({
  shapes: needleShapes(x),
  motion: { type: 'float', ms: 1500, dx: 1.8, dy: 0 },
});

/**
 * The same cover, in layers that move while the station plays: the lights drift, the motif
 * slides, turns, swells or dances, and the needle of the tuning strip searches. Waits for the
 * box to be measured, showing the still cover meanwhile, so nothing jumps.
 */
const LiveCover: React.FC<{
  spec: CoverSpec;
  uid: string;
  mode: 'title' | 'bare';
}> = ({ spec, uid, mode }) => {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0 && (box?.width !== width || box?.height !== height)) {
      setBox({ width, height });
    }
  };

  const placement = useMemo<Placement | null>(() => {
    if (box === null) return null;
    const unit = Math.max(box.width / spec.width, box.height / spec.height);
    return {
      unit,
      left: (box.width - spec.width * unit) / 2,
      top: (box.height - spec.height * unit) / 2,
    };
  }, [box, spec.width, spec.height]);

  const needleLayer = useMemo(() => NEEDLE_LAYER(spec.needleX), [spec.needleX]);

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {placement === null ? (
        <StaticCover spec={spec} uid={uid} mode={mode} />
      ) : (
        <>
          <Svg
            style={StyleSheet.absoluteFill}
            width="100%"
            height="100%"
            viewBox={`0 0 ${spec.width} ${spec.height}`}
            preserveAspectRatio="xMidYMid slice"
          >
            <Defs>
              <FieldDefs spec={spec} uid={uid} />
            </Defs>
            <Field spec={spec} uid={uid} />
            <Sheen spec={spec} uid={uid} />
            <Watermark spec={spec} />
          </Svg>
          <MovingLayer layer={spec.glow} spec={spec} uid={uid} placement={placement} glow />
          {spec.layers.map((layer, index) => (
            <MovingLayer key={index} layer={layer} spec={spec} uid={uid} placement={placement} />
          ))}
          {mode === 'title' && (
            <>
              <Svg
                style={StyleSheet.absoluteFill}
                width="100%"
                height="100%"
                viewBox={`0 0 ${spec.width} ${spec.height}`}
                preserveAspectRatio="xMidYMid slice"
                pointerEvents="none"
              >
                <Defs>
                  <ScrimDefs uid={uid} />
                </Defs>
                <Lockup spec={spec} uid={uid} needle={false} />
              </Svg>
              <MovingLayer layer={needleLayer} spec={spec} uid={uid} placement={placement} />
            </>
          )}
        </>
      )}
    </View>
  );
};

/**
 * The generated cover of a station with no logo (owner, 2026-12-18): a palette, a bold motif
 * and a title, all worked out from the name, so no two stations look alike and the same
 * station always looks the same. While `live`, it moves. It fills its parent and is
 * decoration only: screen readers read the card around it.
 */
export const StationCover: React.FC<StationCoverProps> = ({
  name,
  variant = 'tile',
  size,
  aspect = 1,
  live = false,
}) => {
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const backdrop = variant === 'backdrop';
  const spec = coverSpecFor(name, backdrop ? canvasWidthFor(aspect) : 100);
  const compact = !backdrop && size !== undefined && size < COVER_COMPACT_BELOW;
  const mode = backdrop ? 'bare' : compact ? 'monogram' : 'title';
  const moving = live && !reducedMotion && mode !== 'monogram';

  return (
    <View
      style={styles.fill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {moving ? (
        <LiveCover spec={spec} uid={uid} mode={mode === 'title' ? 'title' : 'bare'} />
      ) : (
        <StaticCover spec={spec} uid={uid} mode={mode} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
});
