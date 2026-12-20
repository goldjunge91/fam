import { applyPinchZoom, constrainZoom, toggleDoubleTapZoom } from './brochure-zoom';

describe('brochure zoom transforms', () => {
  const viewport = { width: 390, height: 844 };
  const image = { width: 390, height: 507 };

  it('limits dragging to the actual page edges after zooming', () => {
    expect(
      constrainZoom({ scale: 2, translateX: -900, translateY: -1200 }, viewport, image),
    ).toEqual({ scale: 2, translateX: -390, translateY: -507 });
    expect(constrainZoom({ scale: 2, translateX: 120, translateY: 70 }, viewport, image)).toEqual({
      scale: 2,
      translateX: 0,
      translateY: -337,
    });
  });

  it('centers a short image vertically while allowing horizontal movement', () => {
    expect(constrainZoom({ scale: 1.5, translateX: -90, translateY: 50 }, viewport, image)).toEqual(
      { scale: 1.5, translateX: -90, translateY: -211 },
    );
  });

  it('lets a drag reverse immediately at the edge, including in landscape', () => {
    const landscape = { width: 844, height: 390 };
    const page = { width: 300, height: 390 };
    const edge = constrainZoom({ scale: 2, translateX: 100, translateY: -900 }, landscape, page);
    expect(edge).toEqual({ scale: 2, translateX: -422, translateY: -390 });
    expect(constrainZoom({ ...edge, translateY: edge.translateY + 10 }, landscape, page)).toEqual({
      scale: 2,
      translateX: -422,
      translateY: -380,
    });
  });

  it('tracks a moving two-finger midpoint without a second pan gesture', () => {
    expect(
      applyPinchZoom(
        { scale: 2, translateX: -100, translateY: -400 },
        1.5,
        { x: 130, y: 380 },
        { x: 100, y: 400 },
      ),
    ).toEqual({ scale: 3, translateX: -170, translateY: -820 });
  });

  it('keeps the pinch focal point under the fingers', () => {
    expect(
      applyPinchZoom({ scale: 1, translateX: 0, translateY: 0 }, 2, { x: 120, y: 240 }),
    ).toEqual({ scale: 2, translateX: -120, translateY: -240 });
  });

  it('does not cap repeated pinch zoom', () => {
    const firstZoom = applyPinchZoom({ scale: 9, translateX: 0, translateY: 0 }, 9, {
      x: 0,
      y: 0,
    });

    expect(firstZoom.scale).toBe(81);
  });

  it('resets scale and translation at the minimum before allowing a new focal zoom', () => {
    const shiftedZoom = { scale: 2, translateX: -40, translateY: 24 };
    const resetZoom = applyPinchZoom(shiftedZoom, 0.5, { x: 100, y: 80 });

    expect(resetZoom).toEqual({ scale: 1, translateX: 0, translateY: 0 });
    expect(applyPinchZoom(shiftedZoom, 0.25, { x: 100, y: 80 })).toEqual({
      scale: 1,
      translateX: 0,
      translateY: 0,
    });
    expect(applyPinchZoom(resetZoom, 2, { x: 80, y: 50 })).toEqual({
      scale: 2,
      translateX: -80,
      translateY: -50,
    });
  });

  it('toggles double tap between 2x at the tap point and the original size', () => {
    const zoomed = toggleDoubleTapZoom(
      { scale: 1, translateX: 0, translateY: 0 },
      { x: 80, y: 50 },
    );

    expect(zoomed).toEqual({ scale: 2, translateX: -80, translateY: -50 });
    expect(toggleDoubleTapZoom(zoomed, { x: 80, y: 50 })).toEqual({
      scale: 1,
      translateX: 0,
      translateY: 0,
    });
  });
});
