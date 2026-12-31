// The look of every filter-bar button that opens a popover. It copies `SelectTrigger`
// (components/ui/select.jsx), so buttons and selects in the same row look the same.
export const filterTriggerClass =
  "flex h-8 w-fit items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm whitespace-nowrap text-foreground shadow-sm transition-[color,box-shadow,background-color] outline-none select-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-expanded:border-ring aria-expanded:ring-[3px] aria-expanded:ring-ring/30 max-sm:text-xs dark:bg-input/30 dark:hover:bg-input/50 [&_svg]:shrink-0";
