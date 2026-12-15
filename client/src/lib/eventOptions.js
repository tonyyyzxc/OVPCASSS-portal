export const EVENT_TAGS = ["Meeting", "Deadline", "Document submission", "Student activity", "Student service"];

// Keys match the colors the server accepts.
export const EVENT_COLORS = {
  blue: { name: "Blue", solid: "bg-blue-700", chip: "bg-blue-600/12 border-blue-700 text-blue-950 dark:text-blue-100 dark:border-blue-400 dark:bg-blue-400/20" },
  green: { name: "Green", solid: "bg-green-700", chip: "bg-green-600/14 border-green-700 text-green-950 dark:text-green-100 dark:border-green-400 dark:bg-green-400/20" },
  purple: { name: "Purple", solid: "bg-purple-700", chip: "bg-purple-600/12 border-purple-700 text-purple-950 dark:text-purple-100 dark:border-purple-400 dark:bg-purple-400/20" },
  orange: { name: "Orange", solid: "bg-orange-600", chip: "bg-orange-500/16 border-orange-600 text-orange-950 dark:text-orange-100 dark:border-orange-400 dark:bg-orange-400/20" },
  pink: { name: "Pink", solid: "bg-pink-600", chip: "bg-pink-500/14 border-pink-600 text-pink-950 dark:text-pink-100 dark:border-pink-400 dark:bg-pink-400/20" },
  red: { name: "Red", solid: "bg-red-700", chip: "bg-red-600/12 border-red-700 text-red-950 dark:text-red-100 dark:border-red-400 dark:bg-red-400/20" },
  yellow: { name: "Yellow", solid: "bg-yellow-500", chip: "bg-yellow-400/25 border-yellow-600 text-yellow-950 dark:text-yellow-100 dark:border-yellow-400 dark:bg-yellow-400/20" },
};
export const eventColor = (color) => EVENT_COLORS[color] ?? EVENT_COLORS.blue;
