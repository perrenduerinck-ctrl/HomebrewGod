# Spell-result controls above confirmed casting previews

A long confirmed casting preview could cover the Apply spell results button on a phone. While pending result cards exist, the paid result panel now sits above the ordinary casting toolbar. After they resolve, its ordinary layer returns so Close Cast Panel remains accessible. Reaction windows retain their dedicated higher layer. The screen stylesheet has its own layout cache key so returning users receive the change without changing spell-engine module versions or backend rules.

Three focused pointer tests reproduce the overlap at 390×640, 390×844 and 1366×768. All three fail before the repair. They use the real application styles and ordinary clicks without forced pointer actions, then check result disclosure reopening, casting-preview close controls and the existing reaction layer. The fixture closes previews with the same hidden class as the application. The checks are registered in the browser release gate.

This UI-only repair changes no saved spell or character data, eligibility, payment, effects, catalog rank or Firebase rules. Current published spell progress remains Level 1 **41/57 Playable (71.9%), 0 Partial, 16 Not Started**; catalog **92/368 Playable (25.0%), 67 Partial, 209 Not Started**; cantrips **45/45 Playable**; Advanced/Complete **0**. Publication is recorded in the associated review after validation.
