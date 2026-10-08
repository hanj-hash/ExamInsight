import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn("group/tabs flex flex-col gap-4 w-full", className)}
      {...props} />
  );
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-full md:w-fit items-center justify-start rounded-2xl p-1.5 bg-slate-200/70 dark:bg-slate-800/90 border border-slate-300/70 dark:border-slate-700/80 flex-wrap h-auto min-h-11 gap-1.5 shadow-inner",
  {
    variants: {
      variant: {
        default: "",
        line: "gap-1 bg-transparent border-0 shadow-none p-0",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props} />
  );
}

function TabsTrigger({
  className,
  ...props
}) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-200 cursor-pointer",
        "text-slate-600 dark:text-slate-300 hover:text-navy dark:hover:text-white hover:bg-slate-300/40 dark:hover:bg-slate-700/60",
        "data-active:bg-white data-active:text-navy data-active:shadow-md data-active:border data-active:border-slate-200/80",
        "dark:data-active:bg-slate-900 dark:data-active:text-white dark:data-active:border-slate-700 dark:data-active:shadow-lg",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props} />
  );
}

function TabsContent({
  className,
  ...props
}) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props} />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
