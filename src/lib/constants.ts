/**
 * Shared constants used across the app.
 */

/** Currency code used for all monetary display and share text. */
export const CURRENCY = "MYR";

/** Minimum allowed confirmed diner count (accepted or custom). */
export const MIN_CUSTOM_DINER_COUNT = 1;

/** Practical safety maximum for confirmed diner counts to prevent excessive allocation. */
export const MAX_CUSTOM_DINER_COUNT = 200;

/** Friendly emoji pool assigned to new people. */
export const NICE_EMOJIS = ["🙂", "😊", "🌟", "🌸", "🍀", "🐱", "🐶", "🦊", "🐼", "🐨", "🦁", "🐯", "🦄", "🌈", "⭐", "🍎", "🍊", "🍋", "🍇", "🍓", "🍉", "🍍", "🥑", "🌻", "🌷", "🌼", "🌵", "🎈", "🎉", "✨", "💫", "🔥", "❄️", "🍄", "🌙", "☀️", "🌍", "🌊", "🦋", "🐙", "🦉", "🦜", "🦚", "🦩", "🐢", "🐠", "🐬", "🐳", "🦕", "🦖", "🚀", "🛸", "🎨", "🎭", "🎪", "🎯", "🎲", "🧩", "🎸", "🎺", "🎻", "🎹", "🥁", "🎤", "🎧", "📚", "✏️", "🖍️", "🔮", "💎", "🔑", "🗝️", "🛡️", "⚔️", "🏹", "🧸", "🪀", "🪁", "🎀", "🎁", "🎗️", "🏆", "🥇", "🥈", "🥉", "🏅", "🎖️", "🏵️", "🎗️", "🎫", "🎟️", "🎬", "🎥", "📷", "🔭", "🔬", "🧬", "🧪", "🌡️", "🧯", "🚒", "🚑", "🚓", "🚕", "🚗", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐", "🛻", "🚚", "🚛", "🚜", "🏍️", "🛵", "🚲", "🛴", "🚂", "🚆", "🚅", "🚄", "🚈", "🚝", "🚞", "🚋", "🚃", "🚟", "🚠", "🚡", "🛩️", "✈️", "🛫", "🛬", "🚀", "🛸", "🚁", "🛶", "⛵", "🚤", "🛥️", "🛳️", "⛴️", "🚢", "⚓", "🪝", "⛽", "🚨", "🚥", "🚦", "🛑", "🚧", "⚠️", "🚸", "🚏", "🗺️", "🧭", "🛤️", "🛣️", "🏕️", "🏖️", "🏜️", "🏝️", "🏞️", "🏟️", "🏛️", "🏗️", "🧱", "🪨", "🪵", "🛖", "🏘️", "🏚️", "🏠", "🏡", "🏢", "🏣", "🏤", "🏥", "🏦", "🏨", "🏩", "🏪", "🏫", "🏬", "🏭", "🏯", "🏰", "💒", "🗼", "🗽", "⛪", "🕌", "🛕", "🕍", "⛩️", "🕋", "⛲", "⛺", "🌁", "🌃", "🏙️", "🌄", "🌅", "🌆", "🌇", "🌉", "♨️", "🎠", "🎡", "🎢", "💈", "🎪", "🚂", "🚃", "🚄", "🚅", "🚆", "🚇", "🚈", "🚉", "🚊", "🚝", "🚞", "🚋", "🚌", "🚍", "🚎", "🚐", "🚑", "🚒", "🚓", "🚔", "🚕", "🚖", "🚗", "🚘", "🚙", "🚚", "🚛", "🚜", "🏎️", "🏍️", "🛵", "🚲", "🛴", "🚏", "🛤️", "🛣️", "🛢️", "⛽", "🚨", "🚥", "🚦", "🛑", "🚧", "⚓", "⛵", "🛶", "🚤", "🛳️", "⛴️", "🛥️", "🚢", "✈️", "🛩️", "🛫", "🛬", "🪂", "💺", "🚁", "🚟", "🚠", "🚡", "🛰️", "🚀", "🛸", "🛎️", "🧳", "⌛", "⏳", "⌚", "⏰", "⏱️", "⏲️", "🕰️", "🕛", "🕧", "🕐", "🕜", "🕑", "🕝", "🕒", "🕞", "🕓", "🕟", "🕔", "🕠", "🕕", "🕡", "🕖", "🕢", "🕗", "🕣", "🕘", "🕤", "🕙", "🕥", "🕚", "🕦", "🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘", "🌙", "🌚", "🌛", "🌜", "🌡️", "☀️", "🌝", "🌞", "🪐", "⭐", "🌟", "🌠", "🌌", "☁️", "⛅", "⛈️", "🌤️", "🌥️", "🌦️", "🌧️", "🌨️", "❄️", "🌬️", "💨", "🌪️", "🌫️", "🌈", "☂️", "☔", "⚡", "❄️", "☃️", "⛄", "☄️", "🔥", "💧", "🌊"];

// ── Shared Tailwind class strings ────────────────────────────────────────────

/** Standard text input styling (16px on mobile to avoid iOS zoom). */
export const INPUT_CLASS =
  "w-full min-w-0 rounded-md border border-slate-300 px-2 py-2 text-base text-slate-900 outline-none ring-teal-300 focus:ring-2";

/** Bolder text input for item names. */
export const INPUT_ITEM_CLASS =
  "w-full min-w-0 rounded-md border border-slate-300 px-2 py-2 text-base font-medium text-slate-900 outline-none ring-teal-300 focus:ring-2";

/** Primary brand button. */
export const BTN_PRIMARY =
  "rounded-md bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500";

/** Destructive red button (edit/confirm contexts only). */
export const BTN_DANGER =
  "rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500";

/** Destructive red button (larger, for mobile cards). */
export const BTN_DANGER_LG =
  "rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500";

/** Accent teal button. */
export const BTN_ACCENT =
  "rounded-md bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-500";

/** Sky-blue split button. */
export const BTN_SPLIT =
  "rounded-md bg-sky-600 px-2 py-1 text-xs font-semibold text-white hover:bg-sky-500";

/** Sky-blue split button (larger, for mobile cards). */
export const BTN_SPLIT_LG =
  "rounded-md bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500";

/** Rounded card container. */
export const CARD_CLASS =
  "min-w-0 rounded-lg border border-slate-200 bg-white p-4 space-y-3";
