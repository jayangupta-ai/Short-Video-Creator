// Module-level bridge so any UI (timeline, scene list) can drive the active
// preview player without prop-drilling the canvas.

type PlayerApi = {
  seek: (time: number) => void;
  play: () => void;
  pause: () => void;
};

let active: PlayerApi | null = null;

export function registerPlayer(api: PlayerApi | null): void {
  active = api;
}

export function getPlayerApi(): PlayerApi | null {
  return active;
}

export function seekPlayer(time: number): void {
  active?.seek(time);
}

export function playPlayer(): void {
  active?.play();
}

export function pausePlayer(): void {
  active?.pause();
}
