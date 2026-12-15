import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border border-l-4 px-4 py-3 text-sm [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:h-4 [&>svg]:w-4 [&>svg~*]:pl-7",
  {
    variants: {
      variant: {
        default: "border-l-border bg-card text-foreground [&>svg]:text-muted-foreground",
        destructive:
          "border-destructive/30 border-l-destructive bg-destructive/5 text-foreground [&>svg]:text-destructive",
        error:
          "border-destructive/30 border-l-destructive bg-destructive/5 text-foreground [&>svg]:text-destructive",
        warning:
          "border-amber-300/70 border-l-amber-500 bg-amber-50 text-amber-950 [&>svg]:text-amber-700 dark:border-amber-800 dark:border-l-amber-400 dark:bg-amber-950/30 dark:text-amber-100 dark:[&>svg]:text-amber-300",
        success:
          "border-green-300/70 border-l-green-600 bg-green-50 text-green-950 [&>svg]:text-green-700 dark:border-green-800 dark:border-l-green-400 dark:bg-green-950/30 dark:text-green-100 dark:[&>svg]:text-green-300",
        info: "border-blue-300/70 border-l-blue-600 bg-blue-50 text-blue-950 [&>svg]:text-blue-700 dark:border-blue-800 dark:border-l-blue-400 dark:bg-blue-950/30 dark:text-blue-100 dark:[&>svg]:text-blue-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
));
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5
      ref={ref}
      className={cn("mb-1 font-medium leading-none tracking-tight", className)}
      {...props}
    />
  ),
);
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm leading-relaxed [&_p]:leading-relaxed", className)}
    {...props}
  />
));
AlertDescription.displayName = "AlertDescription";

export { Alert, AlertTitle, AlertDescription };
