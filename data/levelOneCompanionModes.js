import {UNSEEN_SERVANT_BODY} from '../spells/guidedCompanion.js';

const operation = (id, label, cost = 'free', ends = false) => ({id, label, cost, ends});

export const LEVEL_ONE_COMPANION_MODES = Object.freeze({
  'unseen-servant': {
    version: 3,
    maxActive: null,
    recastEndsExisting: false,
    cleanup: {
      version: 1,
      label: 'Remove this original servant',
      instructions: 'After this original servant ends, remove only its bound force token and record the actual task state. Ordinary completed tasks stay completed: do not undo poured wine, moved objects, mending or other actual world changes. A replaced or relinked token needs a DM review instead of automatic deletion.',
      prompts: [
        'Checked this original cast and servant token, ending and actual unfinished task.',
        'Removed only this servant; preserved other servants, creatures and completed tasks.'
      ]
    },
    modes: [{
      id: 'simple-task-force',
      label: 'Invisible servant for simple tasks',
      instructions: 'Place an invisible, mindless, shapeless force in an unoccupied space on the ground within 60 feet. It lasts one hour without concentration, has AC 10,1 HP and Strength 2, and cannot attack. Once on each caster turn, a bonus action commands up to 15 feet of movement and an object interaction or simple human-servant task. It continues the ordered task, then waits. A command requiring a task beyond 60 feet from the caster ends it; moving the caster alone is not that command. Actual ground, occupancy, invisibility, task capability and path are DM decisions. Higher slots add no benefit.',
      prompts: [
        'Check the actual ground point within 60 feet, unoccupied placement and original scene/floor. The force is invisible; its known marker does not grant sight of it.',
        'The bound token supplies AC 10,1 HP and Strength 2; it has no ordinary movement turn or attacks. Do not put it into initiative as an independent attacking creature.',
        'Use the paid bonus-action command for a new task or command. Record the actual path of at most15 feet and actual object interaction; continuing an already ordered task does not buy a new command.',
        'At0HP, actual dispelling, the original hour, or a command requiring work beyond 60 feet, end this original servant. Preserve completed world changes during cleanup.'
      ],
      duration: {kind: 'timed', seconds: 3600, concentration: false, label: '1 hour — independent servant'},
      companion: UNSEEN_SERVANT_BODY,
      control: {
        version: 1,
        operations: [
          operation('command-task', 'Command movement / simple task (bonus action)', 'bonus'),
          operation('task-progress', 'Record progress of the already ordered task'),
          operation('range-command-end', 'Command a task beyond 60 feet (bonus action; ends servant)', 'bonus', true),
          operation('destroyed-end', 'End this servant at 0 HP', 'free', true),
          operation('dispelled-end', 'Record this servant actually dispelled', 'free', true)
        ]
      }
    }]
  }
});
