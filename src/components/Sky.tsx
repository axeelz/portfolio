import { useEffect, useRef, type RefObject } from "react";
import { styled } from "styled-system/jsx";

import type { SkyMood } from "../data/skyMoods";

import { skyPalette } from "../data/skyMoods";
import useMediaQuery from "../hooks/useMediaQuery";
import { skyMoment } from "../utils/sun";

const PIXEL_SIZE = 4;
const LIVE_FRAME_MS = 320;
const MOOD_FRAME_MS = 80;
const DISSOLVE_FRAME_MS = 40;
const MINUTE_MS = 60_000;
const DENSITY = 0.03;
const TOP_ROW = 13;
const COLUMNS_PER_CLOUD = 45;

const CLOUD_SPRITES = [
  [
    "...........######.............",
    "..........########............",
    ".........##########.####......",
    ".....####################.....",
    "....######################....",
    "...#######################....",
    "...########################...",
    ".############################.",
    "##############################",
    "##############################",
    ".############################.",
  ],
  [
    "........####........",
    ".......######.......",
    "...##.########......",
    "..##############....",
    ".################...",
    ".##################.",
    "####################",
    "####################",
    ".##################.",
  ],
  [
    "...................##########...........",
    "............##################..........",
    "...........###################..........",
    "..........#########################.....",
    ".....###############################....",
    "....################################....",
    "...#################################....",
    "...#################################....",
    ".######################################.",
    "########################################",
    "########################################",
    ".######################################.",
  ],
];
const CLOUD_MARGIN = Math.max(...CLOUD_SPRITES.map(([row]) => row.length));

const WIND = { calm: 0.1, breezy: 0.4, gale: 0.9 };
const INTENSITY = { none: 0, light: 0.15, steady: 0.5, heavy: 0.9 };

const DISC_RADIUS = 9;
const BOLT_EVERY = 70;
const BOLT_FRAMES = 4;

// Order in which the pixels of a 4x4 cell switch, for gradients and dissolves
const DITHER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const DITHER_STEPS = 16;

const CLOUD_COLORS = {
  dawn: "#ecc6d3",
  day: "#d9dae9",
  dusk: "#edd0b3",
  night: "#c9cbe6",
};

/** Bright and dim colours of the stars. */
const STAR_COLORS = {
  dawn: ["#ffb3c7", "#a85f7c"],
  day: ["#c9cde6", "#4a4e6e"],
  dusk: ["#ffb870", "#b0763f"],
  night: ["#ffffff", "#454b78"],
};

const Canvas = styled("canvas", {
  base: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: -1,
    width: "100%",
    borderRadius: "inherit",
    imageRendering: "pixelated",
    pointerEvents: "none",
    "@media (prefers-reduced-motion: no-preference)": {
      animation: "fadeIn 1100ms ease-out both",
    },
  },
});

const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** One cloud per slot of the drift loop, fully inside it, so clouds never overlap. */
const placeClouds = (columns: number, rows: number) =>
  Array.from({ length: Math.floor((columns + CLOUD_MARGIN) / COLUMNS_PER_CLOUD) }, (_, index) => {
    const sprite = CLOUD_SPRITES[index % CLOUD_SPRITES.length];
    const slack = COLUMNS_PER_CLOUD - sprite[0].length;
    return {
      x: index * COLUMNS_PER_CLOUD + Math.floor(hash(index, 1) * slack),
      y: TOP_ROW + Math.floor(hash(index, 2) * Math.max(1, rows - TOP_ROW - sprite.length)),
      sprite,
    };
  });

const placeStars = (columns: number, rows: number) => {
  const stars = [];
  for (let y = TOP_ROW; y < rows - 2; y += 2) {
    for (let x = 1; x < columns - 1; x += 2) {
      const seed = hash(x * 1.3, y * 2.1);
      if (seed < DENSITY * (1 - y / (rows * 1.25))) {
        stars.push({
          x,
          y,
          isBig: hash(x, y) > 0.9,
          phase: hash(y, x) * Math.PI * 2,
          twinkles: hash(x + 3, y) > 0.7,
        });
      }
    }
  }
  return stars;
};

const createLayer = (width: number, height: number) => {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  return layer;
};

const paintGradient = (width: number, height: number, bands: string[]) => {
  const layer = createLayer(width, height);
  const context = layer.getContext("2d");
  if (!context) return layer;

  const lastBand = bands.length - 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const band = Math.floor((y / height) * lastBand + DITHER[y % 4][x % 4] / DITHER_STEPS);
      context.fillStyle = bands[Math.min(lastBand, band)];
      context.fillRect(x, y, 1, 1);
    }
  }
  return layer;
};

const paintDisc = (
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  isMoon: boolean,
) => {
  for (let y = -DISC_RADIUS; y <= DISC_RADIUS; y++) {
    for (let x = -DISC_RADIUS; x <= DISC_RADIUS; x++) {
      const isInside = Math.hypot(x, y) < DISC_RADIUS;
      const isShadow = isMoon && Math.hypot(x + 5, y + 2) < DISC_RADIUS - 1;
      if (isInside && !isShadow) context.fillRect(centerX + x, centerY + y, 1, 1);
    }
  }
};

const dropCount = (area: number, intensity: number) => (area / 300) * (0.3 + intensity * 1.4);

const paintRain = (
  context: CanvasRenderingContext2D,
  frame: number,
  wind: number,
  intensity: number,
) => {
  const { width, height } = context.canvas;
  for (let index = 0; index < dropCount(width * height, intensity); index++) {
    const y = (hash(index, 5) * height + frame * (4 + hash(index, 6) * 3)) % height;
    const x = (hash(index, 7) * width + y * wind) % width;
    for (let step = 0; step < 4; step++) {
      context.fillRect(Math.floor(x + step * wind), Math.floor(y + step), 1, 1);
    }
  }
};

const paintSnow = (
  context: CanvasRenderingContext2D,
  frame: number,
  wind: number,
  intensity: number,
) => {
  const { width, height } = context.canvas;
  for (let index = 0; index < dropCount(width * height, intensity); index++) {
    const speed = 0.35 + hash(index, 6) * 0.5;
    const y = (hash(index, 5) * height + frame * speed) % height;
    const sway = Math.sin(frame * 0.05 + index) * 3;
    const x = (hash(index, 7) * width + frame * wind + sway + width) % width;
    const size = hash(index, 8) > 0.8 ? 2 : 1;
    context.fillRect(Math.floor(x), Math.floor(y), size, size);
  }
};

// A bolt rather than a flash of the whole sky, which could trigger seizures
const paintBolt = (context: CanvasRenderingContext2D, skyRows: number, frame: number) => {
  if (frame % BOLT_EVERY >= BOLT_FRAMES) return;

  const strike = Math.floor(frame / BOLT_EVERY);
  let x = Math.floor(context.canvas.width * (0.15 + hash(strike, 9) * 0.7));
  for (let y = TOP_ROW + 8; y < skyRows; y++) {
    x += hash(strike, Math.floor(y / 3)) > 0.5 ? 1 : -1;
    context.fillRect(x, y, 2, 1);
  }
};

interface SkyProps {
  until: RefObject<HTMLElement | null>;
  mood?: SkyMood;
}

// Clouds in light mode, stars in dark mode, or a full scene when there is a mood
const Sky = ({ until, mood }: SkyProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const hero = canvas?.parentElement;
    if (!canvas || !context || !hero) return;

    let stars: ReturnType<typeof placeStars> = [];
    let clouds: ReturnType<typeof placeClouds> = [];
    let tick = 0;
    let skyRows = 0;
    let gradient: HTMLCanvasElement | undefined;

    // What was on screen before, erased pixel by pixel over the new sky
    const leaving = createLayer(canvas.width, canvas.height);
    if (!reducedMotion) leaving.getContext("2d")?.drawImage(canvas, 0, 0);
    let dissolveStep = 0;

    const paintStars = ([bright, dim]: string[]) => {
      for (const { x, y, isBig, phase, twinkles } of stars) {
        if (isBig) {
          context.fillStyle = dim;
          context.fillRect(x - 1, y, 3, 1);
          context.fillRect(x, y - 1, 1, 3);
        }

        const isLit = !twinkles || Math.sin(tick * 0.9 + phase) > -0.2;
        context.fillStyle = isLit ? bright : dim;
        context.fillRect(x, y, 1, 1);
      }
    };

    const paintClouds = (color: string, shade = color, drift = tick, visible = clouds) => {
      const span = canvas.width + CLOUD_MARGIN;

      for (const { x, y, sprite } of visible) {
        const left = ((x + drift) % span) - CLOUD_MARGIN;
        sprite.forEach((row, rowIndex) => {
          context.fillStyle = rowIndex > sprite.length * 0.65 ? shade : color;
          Array.from(row).forEach((pixel, column) => {
            if (pixel !== "#") return;
            context.fillRect(left + column, y + rowIndex, 1, 1);
          });
        });
      }
    };

    const paintLiveSky = () => {
      const moment = skyMoment(new Date());
      if (document.documentElement.classList.contains("dark")) paintStars(STAR_COLORS[moment]);
      else paintClouds(CLOUD_COLORS[moment]);
    };

    const palette = mood && skyPalette(mood);
    const paintMood = (mood: SkyMood, palette: ReturnType<typeof skyPalette>) => {
      const { moment, weather } = mood;
      const wind = WIND[mood.wind];
      const intensity = INTENSITY[mood.intensity];
      const isNight = moment === "night";
      const isLow = moment === "dawn" || moment === "dusk";
      const isOvercast = weather === "rain" || weather === "storm";

      if (gradient) context.drawImage(gradient, 0, 0);
      if (isNight && !isOvercast) paintStars([palette.accent, palette.dimAccent]);

      context.fillStyle = palette.accent;
      if (weather === "clear" || weather === "cloudy") {
        const discY = Math.floor(TOP_ROW + (skyRows - TOP_ROW) * (isLow ? 0.7 : 0.3));
        paintDisc(context, Math.floor(canvas.width * 0.76), discY, isNight);
      }
      if (weather === "storm" && !reducedMotion) paintBolt(context, skyRows, tick);

      const drift = Math.floor(tick * (0.05 + wind * 0.6));
      const visible = clouds.filter(
        (_, index) => mood.clouds === "many" || (mood.clouds === "few" && index % 3 === 0),
      );
      paintClouds(palette.cloud, palette.shade, drift, visible);

      if (isOvercast) {
        context.fillStyle = palette.dimAccent;
        paintRain(context, tick, wind, intensity);
      }
      if (weather === "snow") {
        context.fillStyle = palette.accent;
        paintSnow(context, tick, wind, intensity);
      }
    };

    const paint = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (mood && palette) paintMood(mood, palette);
      else paintLiveSky();
      context.drawImage(leaving, 0, 0);
    };

    const dissolve = () => {
      const eraser = leaving.getContext("2d");
      for (let y = 0; y < leaving.height; y++) {
        for (let x = 0; x < leaving.width; x++) {
          if (DITHER[y % 4][x % 4] === dissolveStep) eraser?.clearRect(x, y, 1, 1);
        }
      }
      dissolveStep += 1;
      paint();
      if (dissolveStep === DITHER_STEPS) window.clearInterval(dissolveInterval);
    };
    const dissolveInterval = reducedMotion
      ? undefined
      : window.setInterval(dissolve, DISSOLVE_FRAME_MS);

    const layout = () => {
      canvas.width = Math.ceil(hero.offsetWidth / PIXEL_SIZE);
      canvas.height = Math.floor(hero.offsetHeight / PIXEL_SIZE);
      skyRows = Math.ceil(((until.current?.offsetTop ?? 0) - 8) / PIXEL_SIZE);
      canvas.style.height = `${canvas.height * PIXEL_SIZE}px`;
      stars = placeStars(canvas.width, skyRows);
      clouds = placeClouds(canvas.width, skyRows);
      gradient = palette && paintGradient(canvas.width, canvas.height, palette.bands);
      paint();
    };

    const resizeObserver = new ResizeObserver(layout);
    resizeObserver.observe(hero);
    // A font swap can rewrap the bio and move it up without resizing the hero.
    if (until.current) resizeObserver.observe(until.current);

    const themeObserver = new MutationObserver(paint);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const animate = () => {
      if (document.hidden || window.scrollY >= hero.offsetHeight) return;
      if (!reducedMotion) tick += 1;
      paint();
    };
    const frameMs = mood ? MOOD_FRAME_MS : LIVE_FRAME_MS;
    const interval = window.setInterval(animate, reducedMotion ? MINUTE_MS : frameMs);

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.clearInterval(interval);
      window.clearInterval(dissolveInterval);
    };
  }, [until, mood, reducedMotion]);

  return <Canvas ref={canvasRef} aria-hidden />;
};

export default Sky;
