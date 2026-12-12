import { createAudioPlayer } from "expo-audio";
import type { AudioPlayer } from "expo-audio";
import type { VerdictOutcome } from "@/components/scan/VerdictCard";

/**
 * SCN-SCAN-09: the optional beep. One short tone per outcome (`assets/sounds/README.md`), so an
 * assistant looking at the student — not the phone — hears the answer. Off when Settings → Scan
 * sound is off. It follows the phone's own volume and silent switch: we never force sound on.
 *
 * Players are created on first use and reused (one per tone): a scan should not pay for loading a
 * file. Never throws — a phone that cannot play is simply silent (SRS §7.5).
 */

const SOURCES = {
  admitted: require("../../../assets/sounds/admitted.wav"),
  already: require("../../../assets/sounds/already.wav"),
  refused: require("../../../assets/sounds/refused.wav"),
  neutral: require("../../../assets/sounds/neutral.wav"),
} as const;

type Tone = keyof typeof SOURCES;

const TONE: Record<VerdictOutcome, Tone> = {
  admitted: "admitted",
  already: "already",
  refused: "refused",
  queued: "neutral",
  unreachable: "neutral",
};

const players: Partial<Record<Tone, AudioPlayer>> = {};

function playerFor(tone: Tone): AudioPlayer {
  players[tone] ??= createAudioPlayer(SOURCES[tone]);
  return players[tone] as AudioPlayer;
}

export async function verdictSound(outcome: VerdictOutcome): Promise<void> {
  try {
    const player = playerFor(TONE[outcome]);
    await player.seekTo(0); // a tone that played before is at its end
    player.play();
  } catch {
    // no audio on this device right now: silently skipped
  }
}

/** Load the players ahead of the first scan, so the first verdict is not late. */
export function preloadVerdictSounds(): void {
  try {
    (Object.keys(SOURCES) as Tone[]).forEach(playerFor);
  } catch {
    // ignored: `verdictSound` tries again on use
  }
}
