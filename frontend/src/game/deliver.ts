import type { AnswerResponse } from '../../../shared/api';
import { beginRun, Refused, sendAnswer } from '../api';
import type { Campfire } from './campfire';
import { clock } from './pace';

/**
 * Sends an answer, and keeps trying for as long as the fire burns. When a reply gets lost the
 * answer may have landed anyway, and sending it again would only say it's already on the fire.
 */
export async function deliver(
  fire: Campfire,
  runId: string,
  text: string,
  onTrouble: (message: string) => void,
): Promise<AnswerResponse> {
  let unsure = false;
  for (;;) {
    try {
      if (unsure) {
        const rarity = fire.catchUp(await beginRun(runId), clock());
        if (rarity) return { result: 'accepted', name: text, rarity };
      }
      return await sendAnswer(runId, text);
    } catch (error) {
      if (error instanceof Refused || fire.isDone(clock())) throw error;
      unsure = true;
      onTrouble('Lost the campfire. Trying again…');
    }
  }
}
