/**
 * Shared constants used across the app.
 */

/** Currency code used for all monetary display and share text. */
export const CURRENCY = "MYR";

/** Friendly emoji pool assigned to new people. */
export const NICE_EMOJIS = ["🙂", "😊", "🌟", "🌸", "🍀", "🐱", "🐶", "🦊", "🐼", "🐨", "🦁", "🐯", "🦄", "🌈", "⭐", "🍎", "🍊", "🍋", "🍇", "🍓", "🍉", "🍍", "🥑", "🌻", "🌷", "🌼", "🌵", "🎈", "🎉", "✨", "💫", "🔥", "❄️", "🍄", "🌙", "☀️", "🌍", "🌊", "🦋", "🐙", "🦉", "🦜", "🦚", "🦩", "🐢", "🐠", "🐬", "🐳", "🦕", "🦖", "🚀", "🛸", "🎨", "🎭", "🎪", "🎯", "🎲", "🧩", "🎸", "🎺", "🎻", "🎹", "🥁", "🎤", "🎧", "📚", "✏️", "🖍️", "🔮", "💎", "🔑", "🗝️", "🛡️", "⚔️", "🏹", "🧸", "🪀", "🪁", "🎀", "🎁", "🎗️", "🏆", "🥇", "🥈", "🥉", "🏅", "🎖️", "🏵️", "🎗️", "🎫", "🎟️", "🎬", "🎥", "📷", "🔭", "🔬", "🧬", "🧪", "🌡️", "🧯", "🚒", "🚑", "🚓", "🚕", "🚗", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐", "🛻", "🚚", "🚛", "🚜", "🏍️", "🛵", "🚲", "🛴", "🚂", "🚆", "🚅", "🚄", "🚈", "🚝", "🚞", "🚋", "🚃", "🚟", "🚠", "🚡", "🛩️", "✈️", "🛫", "🛬", "🚀", "🛸", "🚁", "🛶", "⛵", "🚤", "🛥️", "🛳️", "⛴️", "🚢", "⚓", "🪝", "⛽", "🚨", "🚥", "🚦", "🛑", "🚧", "⚠️", "🚸", "🚏", "🗺️", "🧭", "🛤️", "🛣️", "🏕️", "🏖️", "🏜️", "🏝️", "🏞️", "🏟️", "🏛️", "🏗️", "🧱", "🪨", "🪵", "🛖", "🏘️", "🏚️", "🏠", "🏡", "🏢", "🏣", "🏤", "🏥", "🏦", "🏨", "🏩", "🏪", "🏫", "🏬", "🏭", "🏯", "🏰", "💒", "🗼", "🗽", "⛪", "🕌", "🛕", "🕍", "⛩️", "🕋", "⛲", "⛺", "🌁", "🌃", "🏙️", "🌄", "🌅", "🌆", "🌇", "🌉", "♨️", "🎠", "🎡", "🎢", "💈", "🎪", "🚂", "🚃", "🚄", "🚅", "🚆", "🚇", "🚈", "🚉", "🚊", "🚝", "🚞", "🚋", "🚌", "🚍", "🚎", "🚐", "🚑", "🚒", "🚓", "🚔", "🚕", "🚖", "🚗", "🚘", "🚙", "🚚", "🚛", "🚜", "🏎️", "🏍️", "🛵", "🚲", "🛴", "🚏", "🛤️", "🛣️", "🛢️", "⛽", "🚨", "🚥", "🚦", "🛑", "🚧", "⚓", "⛵", "🛶", "🚤", "🛳️", "⛴️", "🛥️", "🚢", "✈️", "🛩️", "🛫", "🛬", "🪂", "💺", "🚁", "🚟", "🚠", "🚡", "🛰️", "🚀", "🛸", "🛎️", "🧳", "⌛", "⏳", "⌚", "⏰", "⏱️", "⏲️", "🕰️", "🕛", "🕧", "🕐", "🕜", "🕑", "🕝", "🕒", "🕞", "🕓", "🕟", "🕔", "🕠", "🕕", "🕡", "🕖", "🕢", "🕗", "🕣", "🕘", "🕤", "🕙", "🕥", "🕚", "🕦", "🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘", "🌙", "🌚", "🌛", "🌜", "🌡️", "☀️", "🌝", "🌞", "🪐", "⭐", "🌟", "🌠", "🌌", "☁️", "⛅", "⛈️", "🌤️", "🌥️", "🌦️", "🌧️", "🌨️", "❄️", "🌬️", "💨", "🌪️", "🌫️", "🌈", "☂️", "☔", "⚡", "❄️", "☃️", "⛄", "☄️", "🔥", "💧", "🌊"];

// ── Shared Tailwind class strings ────────────────────────────────────────────

/** Standard text input styling. */
export const INPUT_CLASS =
  "w-full rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900 outline-none ring-emerald-300 focus:ring-2";

/** Bolder text input for item names. */
export const INPUT_ITEM_CLASS =
  "w-full rounded-md border border-slate-300 px-2 py-1 text-sm font-medium text-slate-900 outline-none ring-emerald-300 focus:ring-2";

/** Primary dark button. */
export const BTN_PRIMARY =
  "rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700";

/** Destructive red button. */
export const BTN_DANGER =
  "rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500";

/** Destructive red button (larger, for mobile cards). */
export const BTN_DANGER_LG =
  "rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500";

/** Accent emerald button. */
export const BTN_ACCENT =
  "rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500";

/** Sky-blue split button. */
export const BTN_SPLIT =
  "rounded-md bg-sky-600 px-2 py-1 text-xs font-semibold text-white hover:bg-sky-500";

/** Sky-blue split button (larger, for mobile cards). */
export const BTN_SPLIT_LG =
  "rounded-md bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500";

/** Rounded card container. */
export const CARD_CLASS =
  "rounded-lg border border-slate-200 bg-white p-4 space-y-3";
