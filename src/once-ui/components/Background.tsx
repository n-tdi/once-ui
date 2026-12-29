"use client";

import React, { CSSProperties, forwardRef, useEffect, useRef } from "react";
import { SpacingToken } from "../types";
import { Flex } from "./Flex";
import { DisplayProps } from "../interfaces";
import styles from "./Background.module.scss";
import classNames from "classnames";

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref && "current" in ref) {
    (ref as React.MutableRefObject<T | null>).current = value;
  }
}

interface MaskProps {
  cursor?: boolean;
  x?: number;
  y?: number;
  radius?: number;
}

interface GradientProps {
  display?: boolean;
  opacity?: DisplayProps["opacity"];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tilt?: number;
  colorStart?: string;
  colorEnd?: string;
}

interface DotsProps {
  display?: boolean;
  opacity?: DisplayProps["opacity"];
  color?: string;
  size?: SpacingToken;
}

interface GridProps {
  display?: boolean;
  opacity?: DisplayProps["opacity"];
  color?: string;
  width?: string;
  height?: string;
}

interface LinesProps {
  display?: boolean;
  opacity?: DisplayProps["opacity"];
  size?: SpacingToken;
}

interface BackgroundProps extends React.ComponentProps<typeof Flex> {
  position?: CSSProperties["position"];
  gradient?: GradientProps;
  dots?: DotsProps;
  grid?: GridProps;
  lines?: LinesProps;
  mask?: MaskProps;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

const Background = forwardRef<HTMLDivElement, BackgroundProps>(
  (
    {
      position = "fixed",
      gradient = {},
      dots = {},
      grid = {},
      lines = {},
      mask = {},
      children,
      className,
      style,
      ...rest
    },
    forwardedRef,
  ) => {
    const dotsColor = dots.color ?? "brand-on-background-weak";
    const dotsSize = "var(--static-space-" + (dots.size ?? "24") + ")";

    const maskRef = useRef<HTMLDivElement>(null);
    const artworkRef = useRef<HTMLDivElement>(null);
    const backgroundRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      setRef(forwardedRef, backgroundRef.current);
    }, [forwardedRef]);

    useEffect(() => {
      const background = backgroundRef.current;
      const spotlight = maskRef.current;
      const artwork = artworkRef.current;
      if (!mask.cursor || !background || !spotlight || !artwork) return;

      let x = 0;
      let y = 0;
      let targetX = 0;
      let targetY = 0;
      let frame: number | null = null;
      let previousTime: number | null = null;

      const animate = (time: number) => {
        // Preserve the original 5% easing at 60 Hz across different refresh rates.
        const elapsed = previousTime === null ? 1000 / 60 : time - previousTime;
        const ease = 1 - Math.pow(0.95, (elapsed * 60) / 1000);
        x += (targetX - x) * ease;
        y += (targetY - y) * ease;
        const settled = Math.max(Math.abs(targetX - x), Math.abs(targetY - y)) < 0.5;
        if (settled) {
          x = targetX;
          y = targetY;
        }

        // Slide the mask over stationary artwork without redrawing the gradients.
        spotlight.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        artwork.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
        previousTime = settled ? null : time;
        frame = settled ? null : requestAnimationFrame(animate);
      };

      const handleMouseMove = (event: MouseEvent) => {
        const rect = position === "fixed" ? null : background.getBoundingClientRect();
        targetX = event.clientX - (rect?.left ?? 0);
        targetY = event.clientY - (rect?.top ?? 0);
        if (frame === null && (targetX !== x || targetY !== y)) {
          frame = requestAnimationFrame(animate);
        }
      };

      document.addEventListener("mousemove", handleMouseMove);
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        if (frame !== null) cancelAnimationFrame(frame);
      };
    }, [mask.cursor, position]);

    const maskStyle = (): CSSProperties => {
      if (mask.cursor) {
        return {
          "--mask-radius": `${mask.radius || 50}vh`,
        } as CSSProperties;
      }

      if (mask.x != null && mask.y != null) {
        return {
          "--mask-position-x": `${mask.x}%`,
          "--mask-position-y": `${mask.y}%`,
          "--mask-radius": `${mask.radius || 50}vh`,
        } as CSSProperties;
      }

      return {};
    };

    // Only rotated gradients need extra coverage beyond the visible bounds.
    const scale = gradient.tilt ? 4 : 1;
    const gradientPosition = (percent = 50) => 50 + (percent - 50) / scale;

    const layers = (
      <>
        {gradient.display && (
          <Flex
            position="absolute"
            className={classNames(styles.gradient, gradient.tilt && styles.rotated)}
            opacity={gradient.opacity}
            pointerEvents="none"
            style={{
              ["--gradient-position-x" as string]: `${gradientPosition(gradient.x)}%`,
              ["--gradient-position-y" as string]: `${gradientPosition(gradient.y)}%`,
              ["--gradient-width" as string]: `${(gradient.width ?? 100) / scale}%`,
              ["--gradient-height" as string]: `${(gradient.height ?? 100) / scale}%`,
              ["--gradient-tilt" as string]: gradient.tilt != null ? `${gradient.tilt}deg` : "0deg",
              ["--gradient-color-start" as string]: gradient.colorStart
                ? `var(--${gradient.colorStart})`
                : "var(--brand-solid-strong)",
              ["--gradient-color-end" as string]: gradient.colorEnd
                ? `var(--${gradient.colorEnd})`
                : "var(--brand-solid-weak)",
            }}
          />
        )}
        {dots.display && (
          <Flex
            position="absolute"
            top="0"
            left="0"
            fill
            pointerEvents="none"
            className={styles.dots}
            opacity={dots.opacity}
            style={
              {
                "--dots-color": `var(--${dotsColor})`,
                "--dots-size": dotsSize,
              } as React.CSSProperties
            }
          />
        )}
        {lines.display && (
          <Flex
            position="absolute"
            top="0"
            left="0"
            fill
            pointerEvents="none"
            className={styles.lines}
            opacity={lines.opacity}
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, var(--brand-on-background-weak) 0, var(--brand-on-background-weak) 0.5px, var(--static-transparent) 0.5px, var(--static-transparent) ${dots.size})`,
            }}
          />
        )}
        {grid.display && (
          <Flex
            position="absolute"
            top="0"
            left="0"
            fill
            pointerEvents="none"
            className={styles.grid}
            opacity={grid.opacity}
            style={{
              backgroundSize: `
                ${grid.width || "var(--static-space-32)"}
                ${grid.height || "var(--static-space-32)"}`,
              backgroundPosition: "0 0",
              backgroundImage: `
                linear-gradient(
                  90deg,
                  var(--${grid.color || "brand-on-background-weak"}) 0,
                  var(--${grid.color || "brand-on-background-weak"}) 1px,
                  var(--static-transparent) 1px,
                  var(--static-transparent) ${grid.width || "var(--static-space-32)"}
                ),
                linear-gradient(
                  0deg,
                  var(--${grid.color || "brand-on-background-weak"}) 0,
                  var(--${grid.color || "brand-on-background-weak"}) 1px,
                  var(--static-transparent) 1px,
                  var(--static-transparent) ${grid.height || "var(--static-space-32)"}
                )
              `,
            }}
          />
        )}
        {children}
      </>
    );

    return (
      <Flex
        ref={backgroundRef}
        fill
        position={position}
        className={classNames(mask.cursor ? styles.cursor : styles.mask, className)}
        top="0"
        left="0"
        zIndex={0}
        overflow="hidden"
        style={{
          ...maskStyle(),
          ...style,
        }}
        {...rest}
      >
        {mask.cursor ? (
          <div ref={maskRef} className={styles.spotlight}>
            <div ref={artworkRef} className={styles.artwork}>
              {layers}
            </div>
          </div>
        ) : (
          layers
        )}
      </Flex>
    );
  },
);

Background.displayName = "Background";

export { Background };
