import type { ReactNode } from 'react'

/** Per-activity icons: 24px grid, 2px round strokes, currentColor. Client-only presentation. */
const make = (children: ReactNode) => ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{children}</svg>
)

export const PollIcon = make(<><path d="M5 20V10M12 20V4M19 20v-7" /></>)
export const IdeasIcon = make(<><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>)
export const WordcloudIcon = make(<><path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5a4.8 4.8 0 0 1 .5 9.5H7z" /><path d="M9 14h6" /></>)
export const AnswersIcon = make(<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20l3-4M7 8h10M7 12h6" /></>)
export const EmojiIcon = make(<><circle cx="12" cy="12" r="9" /><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></>)
export const MoodIcon = make(<><rect x="8" y="2" width="8" height="20" rx="4" /><path d="M12 6.5h.01M12 12h.01M12 17.5h.01" /></>)
export const RatingIcon = make(<><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" /></>)
export const SliderIcon = make(<><path d="M3 12h18" /><circle cx="14" cy="12" r="3" fill="currentColor" /></>)
export const MatrixIcon = make(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18M3 12h18" /></>)
export const SketchIcon = make(<><path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z" /><path d="M14 7l3 3" /></>)
export const PickerIcon = make(<><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 8h.01M16 8h.01M8 16h.01M16 16h.01M12 12h.01" /></>)
export const TimerIcon = make(<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></>)
export const QaIcon = make(<><path d="M4 5h16v11H10l-4 4v-4H4z" /><path d="M10 9.5a2 2 0 1 1 2.8 1.8c-.5.3-.8.6-.8 1.2M12 14h.01" /></>)
export const DotsIcon = make(<><circle cx="7" cy="8" r="2" fill="currentColor" /><circle cx="15" cy="7" r="2" fill="currentColor" /><circle cx="7" cy="16" r="2" fill="currentColor" /><circle cx="17" cy="16" r="2" /></>)
export const RankingIcon = make(<><path d="M4 6h10M4 12h14M4 18h18" /></>)
export const GuessIcon = make(<><path d="M4 18h16M7 18v-3M12 18V8M17 18v-5" /><path d="M9 5l3-2 3 2" /></>)
export const GroupsIcon = make(<><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2.5 20a5.5 5.5 0 0 1 11 0M15 15a4.5 4.5 0 0 1 6.5 4" /></>)
