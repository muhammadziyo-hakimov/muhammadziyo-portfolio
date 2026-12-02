import { useEffect, useRef } from 'react';
import { motionTests, type MotionId } from '../art/motion';
import { useSite } from '../state';

export function MotionCanvas({ id, label, ratio }: { id: MotionId; label: string; ratio: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { reducedMotion } = useSite();

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext('2d')!;
    let frame = 0;
    const size = () => {
      const scale = Math.min(window.devicePixelRatio, 2);
      element.width = Math.round(element.clientWidth * scale);
      element.height = Math.round(element.clientHeight * scale);
    };
    // requestAnimationFrame already pauses in background tabs.
    const draw = (now: number) => {
      motionTests[id](context, element.width, element.height, reducedMotion ? 1.4 : now / 1000);
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };
    const observer = new ResizeObserver(() => {
      size();
      if (reducedMotion) draw(0);
    });
    observer.observe(element);
    size();
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [id, reducedMotion]);

  return <canvas ref={canvas} role="img" aria-label={label} style={{ aspectRatio: ratio }} />;
}
