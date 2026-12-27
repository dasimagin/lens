export type Topic = { id: number; name: string; type: string; count: number };
export type Clock = "publish" | "source";
export type Sample = { time: number; bytes: Uint8Array<ArrayBuffer> };

export function check(
  ok: unknown,
  message = "Invalid Tape recording",
): asserts ok {
  if (!ok) throw new Error(message);
}
