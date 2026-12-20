import type { Size } from './brochure-page-layout';

export type ZoomTransform = {
  scale: number;
  translateX: number;
  translateY: number;
};

export type Point = { x: number; y: number };

/** The page scales from the top left. The contained image has symmetric margins. */
function constrainAxis(offset: number, scale: number, viewport: number, image: number) {
  'worklet';
  const center = (viewport * (1 - scale)) / 2;
  const travel = Math.max(0, (image * scale - viewport) / 2);
  return Math.min(center + travel, Math.max(center - travel, offset));
}

export function constrainZoom(zoom: ZoomTransform, viewport: Size, image: Size): ZoomTransform {
  'worklet';
  return {
    scale: zoom.scale,
    translateX: constrainAxis(zoom.translateX, zoom.scale, viewport.width, image.width),
    translateY: constrainAxis(zoom.translateY, zoom.scale, viewport.height, image.height),
  };
}

/** Keep the same point on the page under the moving midpoint of both fingers. */
export function applyPinchZoom(
  current: ZoomTransform,
  scaleChange: number,
  focalPoint: Point,
  previousFocalPoint: Point = focalPoint,
): ZoomTransform {
  'worklet';
  const nextScale = current.scale * scaleChange;

  if (nextScale <= 1) return { scale: 1, translateX: 0, translateY: 0 };

  return {
    scale: nextScale,
    translateX: focalPoint.x - (previousFocalPoint.x - current.translateX) * scaleChange,
    translateY: focalPoint.y - (previousFocalPoint.y - current.translateY) * scaleChange,
  };
}

/** Double tap zooms to 2x at the tapped point, then restores the original view. */
export function toggleDoubleTapZoom(current: ZoomTransform, point: Point): ZoomTransform {
  'worklet';
  if (current.scale > 1) return { scale: 1, translateX: 0, translateY: 0 };

  return {
    scale: 2,
    translateX: point.x - (point.x - current.translateX) * 2,
    translateY: point.y - (point.y - current.translateY) * 2,
  };
}
