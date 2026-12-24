import { ERRANDS, errandStep } from "../lib/quest/forum/errands";
import { ForumErrand } from "./ForumErrand";

interface FolkTalkProps {
  /** "utregg" or "jerry". */
  id: string;
  name: string;
  owned: string[];
  onStep: (npcId: string, n: number) => void;
  onClose: () => void;
}

const noop = () => {};

/** A short talk with Utregg or Jerry in the ghost town: just their errand nodes. */
export function FolkTalk({ id, name, owned, onStep, onClose }: FolkTalkProps) {
  return (
    <div className="space-y-2" data-ocid={`quest.forum.folk_${id}`}>
      <p className="text-[11px] italic text-white/60">{name}</p>
      <ForumErrand
        errand={ERRANDS[id]}
        step={errandStep(owned, id)}
        owned={owned}
        bag={[]}
        onStep={(n) => onStep(id, n)}
        onItem={noop}
        onPlay={noop}
        onGive={noop}
        onTake={noop}
        onKit={noop}
      />
      <button type="button" onClick={onClose} data-ocid="quest.forum.folk_close" className="rounded-lg border border-white/50 px-3 py-1.5 text-sm hover:bg-white/10">
        Walk on
      </button>
    </div>
  );
}
